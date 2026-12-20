import '@fontsource-variable/manrope'
import './scss/main.scss'
import {
  createIcons,
  AudioLines,
  Maximize,
  Menu,
  ArrowUpRight,
  Columns2,
  Rotate3d,
  Plus,
  Minus,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X,
  Sun,
  Thermometer,
  Diameter,
} from 'lucide'
import { planets, metrics } from './planets.js'
import { globe } from './globe.js'

export default function App() {
  const $ = (s) => document.querySelector(s)
  const icons = () =>
    createIcons({
      icons: {
        AudioLines,
        Maximize,
        Menu,
        ArrowUpRight,
        Columns2,
        Rotate3d,
        Plus,
        Minus,
        RotateCcw,
        ChevronLeft,
        ChevronRight,
        X,
        Sun,
        Thermometer,
        Diameter,
      },
    })
  let index = 3
  const showGlobe = globe(),
    choices = $('#choices'),
    modal = $('dialog')
  const BASE_URL = import.meta.env.BASE_URL;
  const thumb = (p) =>
    `<img src="`${BASE_URL}thumbs/${p.id}.webp`" alt="" width="72" height="72">`
  const value = (p, m) => `${p[m[0]]} <small>${m[2]}</small>`
  choices.innerHTML = planets
    .map((p) => `<button type="button">${thumb(p)}${p.name}</button>`)
    .join('')
  function select(i) {
    index = (i + 8) % 8
    const p = planets[index]
    $('h1').textContent = p.name
    $('h1').classList.toggle('long', p.name.length > 6)
    $('#ordinal').textContent = `${p.order} планета от Солнца`
    $('#description').textContent = p.description
    $('#stats').innerHTML = metrics
      .slice(0, 3)
      .map(
        (m) =>
          `<div><dt><i data-lucide="${m[3]}"></i>${m[1]}</dt><dd>${value(p, m)}</dd></div>`,
      )
      .join('')
    Array.from(choices.children).forEach((b, j) =>
      b.setAttribute('aria-pressed', String(j === index)),
    )
    const active = choices.children[index]
    choices.scrollLeft =
      active.offsetLeft - (choices.clientWidth - active.clientWidth) / 2
    showGlobe(p)
    icons()
  }
  Array.from(choices.children).forEach((b, i) => (b.onclick = () => select(i)))
  $('#prev').onclick = () => select(index - 1)
  $('#next').onclick = () => select(index + 1)
  $('#read').onclick = () => {
    const p = planets[index]
    $('dialog article').innerHTML =
      `${thumb(p)}<h2 id="title">${p.name}</h2><p>${p.story}</p><dl>${metrics.map((m) => `<div><dt>${m[1]}</dt><dd>${value(p, m)}</dd></div>`).join('')}</dl>`
    modal.showModal()
  }
  $('#close').onclick = () => modal.close()
  modal.onclick = (e) => {
    if (e.target === modal) modal.close()
  }
  $('.pairs').innerHTML = ['Первая', 'Вторая']
    .map(
      (label) =>
        `<select aria-label="${label} планета">${planets.map((p, i) => `<option value="${i}">${p.name}</option>`).join('')}</select>`,
    )
    .join('')
  const [left, right] = document.querySelectorAll('select')
  function compare() {
    const pair = [planets[left.value], planets[right.value]]
    $('thead').innerHTML =
      `<tr><th scope="col">Показатель</th>${pair.map((p) => `<th scope="col">${thumb(p)}${p.name}</th>`).join('')}</tr>`
    $('tbody').innerHTML = metrics
      .map(
        (m) =>
          `<tr><th scope="row">${m[1]}</th>${pair.map((p) => `<td>${value(p, m)}</td>`).join('')}</tr>`,
      )
      .join('')
  }
  left.onchange = right.onchange = compare
  function setPair() {
    left.selectedIndex = index
    right.selectedIndex = index === 2 ? 3 : 2
    compare()
  }
  $('#versus').onclick = () => {
    setPair()
    location.hash = 'compare'
    $('#compare').scrollIntoView()
  }
  setPair()
  select(index)
  const menu = $('#menu'),
    toggle = $('#toggle')
  function expand(open) {
    toggle.setAttribute('aria-expanded', String(open))
    menu.classList.toggle('open', open)
  }
  toggle.onclick = () => expand(!menu.classList.contains('open'))
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target)) expand(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') expand(false)
  })
  const full = $('#full')
  full.hidden = !document.fullscreenEnabled
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      full.hidden = true
    }
  }
  document.onfullscreenchange = () =>
    full.setAttribute(
      'aria-label',
      document.fullscreenElement
        ? 'Выйти из полноэкранного режима'
        : 'На весь экран',
    )
  let audio
  $('#sound').onclick = async () => {
    try {
      if (!audio) {
        audio = new AudioContext()
        const volume = audio.createGain()
        volume.gain.value = 0
        volume.connect(audio.destination)
        volume.gain.linearRampToValueAtTime(0.035, audio.currentTime + 1)
        for (const frequency of [110, 110.24, 164.81, 220.12, 277.18, 329.63]) {
          const osc = audio.createOscillator()
          osc.frequency.value = frequency
          osc.connect(volume)
          osc.start()
        }
        await audio.resume()
      } else if (audio.state === 'running') await audio.suspend()
      else await audio.resume()
      const on = audio.state === 'running'
      $('#sound').setAttribute('aria-pressed', String(on))
      $('#sound span').textContent = on ? 'Звук вкл.' : 'Звук выкл.'
    } catch {
      $('#sound span').textContent = 'Звук недоступен'
      $('#sound').disabled = true
    }
  }
}
