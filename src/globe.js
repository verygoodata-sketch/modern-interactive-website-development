// Orthographic ray–sphere intersection. Rotate visible surface normals back
// into local space to sample the equirectangular map at each pixel.
export function paint(
  canvas,
  map,
  id,
  yaw,
  pitch,
  scale,
  resolution,
  preview = false,
) {
  const BASE_URL = import.meta.env.BASE_URL;
  const ctx = canvas.getContext('2d')
  const n = resolution,
    saturn = id === 'saturn',
    mars = id === 'mars'
  canvas.width = canvas.height = n
  const pixels = ctx.createImageData(n, n),
    out = pixels.data
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    r = n * scale * (saturn ? 0.265 : 0.495)
  const { width: w, height: h, data: tex } = map
  const tilt = saturn ? -0.4 : mars ? 0.21 : 0,
    c = Math.cos(tilt),
    s = Math.sin(tilt)
  const contrast = mars ? 1.38 : 1.09,
    light = preview ? 0.38 : 0.026
  for (let j = 0, i = 0; j < n; j++) {
    const v = (j + 0.5 - n / 2) / r
    for (let k = 0; k < n; k++, i += 4) {
      const u = (k + 0.5 - n / 2) / r,
        x = c * u + s * v,
        y = c * v - s * u,
        z2 = 1 - x * x - y * y
      if (saturn) {
        const dist = Math.hypot(x, y / 0.26)
        if (dist > 1.19 && dist < 1.87 && (z2 < 0 || y > 0)) {
          const tone =
            (0.89 + 0.1 * Math.sin(dist * 240) + 0.08 * Math.cos(dist * 123)) *
            (dist > 1.68 ? 0.73 : 1)
          out[i] = 218 * tone
          out[i + 1] = 201 * tone
          out[i + 2] = 171 * tone
          out[i + 3] = dist > 1.64 && dist < 1.68 ? 45 : 210
          continue
        }
      }
      if (z2 < 0) continue
      const z = Math.sqrt(z2),
        latitude = Math.asin(y * cp + z * sp) / Math.PI + 0.5
      const longitude = Math.atan2(x, z * cp - y * sp) / (2 * Math.PI) + yaw
      const from =
        (Math.min(h - 1, Math.floor(latitude * h)) * w +
          Math.floor((longitude - Math.floor(longitude)) * w)) *
        4
      const l = -0.68 * u - 0.49 * v + 0.55 * z
      const power =
        light + (1 - light) * Math.pow(Math.max(0, (l + 0.19) / 1.19), 0.73)
      const rim = Math.max(0, l) * Math.pow(1 - z, 4) * 130
      for (let t = 0; t < 3; t++) {
        let val = (tex[from + t] - 115) * contrast + 115
        if (mars) val = val * [1.14, 1.09, 0.99][t] + [4, 7, 8][t]
        out[i + t] = val * power + rim + (1 - power) * [2, 3, 6][t]
      }
      out[i + 3] = 255 * Math.min(1, z2 * r * 0.5)
    }
  }
  ctx.putImageData(pixels, 0, 0)
}

export async function texture(id, limit) {
  const image = new Image()
  image.src = `${BASE_URL}maps/${id}.jpg`;
  await image.decode()
  const buffer = document.createElement('canvas')
  buffer.width = Math.min(limit, image.width)
  buffer.height = buffer.width / 2
  const ctx = buffer.getContext('2d')
  ctx.drawImage(image, 0, 0, buffer.width, buffer.height)
  return ctx.getImageData(0, 0, buffer.width, buffer.height)
}
export const startAngle = (id) =>
  id === 'mars' ? 0.29 : id === 'earth' ? 0.55 : 0.48

export function globe() {
  const canvas = document.querySelector('canvas'),
    poster = document.querySelector('#poster'),
    stage = document.querySelector('#stage')
  const plus = document.querySelector('#plus'),
    minus = document.querySelector('#minus')
  const limited =
    navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 2
  let yaw, pitch, scale, id, map, drag, frame
  function draw() {
    if (!map) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      if (!map) return
      const n = drag
        ? limited
          ? 200
          : 360
        : Math.min(limited ? 560 : 1160, Math.ceil(canvas.clientWidth * 2))
      paint(canvas, map, id, yaw, pitch, scale, n)
      canvas.style.opacity = 1
      poster.hidden = true
    })
  }
  function zoom(step) {
    scale = Math.max(0.65, Math.min(2, scale + step))
    plus.disabled = scale >= 2
    minus.disabled = scale <= 0.65
    draw()
  }
  function reset() {
    yaw = startAngle(id)
    pitch = 0
    scale = 1
    zoom(0)
  }
  plus.onclick = () => zoom(0.2)
  minus.onclick = () => zoom(-0.2)
  document.querySelector('#reset').onclick = reset
  function turn(x, y) {
    yaw -= x / (canvas.clientWidth * 3 * scale)
    pitch = Math.max(
      -1.56,
      Math.min(1.56, pitch - (y * 2) / (canvas.clientWidth * scale)),
    )
    draw()
  }
  canvas.onpointerdown = (e) => {
    if (drag || !map) return
    canvas.setPointerCapture(e.pointerId)
    drag = e
  }
  canvas.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return
    turn(e.clientX - drag.clientX, e.clientY - drag.clientY)
    drag = e
  }
  canvas.onlostpointercapture = () => {
    drag = null
    draw()
  }
  canvas.onkeydown = (e) => {
    const dir = {
      ArrowUp: [0, -40],
      ArrowDown: [0, 40],
      ArrowLeft: [-40, 0],
      ArrowRight: [40, 0],
    }[e.key]
    if (dir) {
      e.preventDefault()
      turn(...dir)
    }
  }
  new ResizeObserver(draw).observe(canvas)
  return async (planet) => {
    map = null
    drag = null
    id = planet.id
    reset()
    canvas.style.opacity = 0
    poster.src = `${BASE_URL}thumbs/${id}.webp`;
    poster.alt = planet.name
    poster.hidden = false
    stage.dataset.planet = id
    stage.classList.remove('static')
    try {
      const next = await texture(id, limited ? 2048 : 4096)
      if (id !== planet.id) return
      map = next
      draw()
    } catch {
      if (planet.id === id) stage.classList.add('static')
    }
  }
}
