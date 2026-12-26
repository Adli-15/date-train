import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import './styles/main.css'
import { invite, stops } from './data/stops.js'
import { Howl, Howler } from 'howler'
import { toBlob } from 'html-to-image'
import lottie from 'lottie-web'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
const lenis = new Lenis()
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add(t => lenis.raf(t * 1000))
gsap.ticker.lagSmoothing(0)

const $ = s => document.querySelector(s)
const base = import.meta.env.BASE_URL
const track = $('#track')
const length = track.getTotalLength()
const at = f => track.getPointAtLength(f * length)
const spot = i => 0.03 + (i / (stops.length - 1)) * 0.94

/* ---------- setup: stations, ticket, stars, fireflies ---------- */
stops.forEach((_, i) => {
  const p = at(spot(i))
  $('#stations').innerHTML += `<circle cx="${p.x}" cy="${p.y}" r="6"/>`
})
$('#scroll').style.height = `${stops.length * 80}vh`

const day = new Date(`${invite.date}T00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'long' })
$('#ticket b').textContent = `${invite.name} • ${day} • ${invite.pickup}`
$('#ticket span').textContent = `Wear: ${invite.outfit}`
$('#hearts').innerHTML = stops.map(() => '<i>♥</i>').join('')
const hearts = [...document.querySelectorAll('#hearts i')]

for (let i = 0; i < 60; i++) {
  $('#stars').innerHTML += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%"></i>`
}
for (let i = 0; i < 15; i++) {
  $('#flies').innerHTML += `<i style="left:${Math.random() * 100}%;top:${30 + Math.random() * 50}%;animation-delay:-${Math.random() * 4}s"></i>`
}

/* ---------- walking sprites and effects ---------- */
const seq = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`)
// Key order matters: it matches the path angle, clockwise from east
const walk = {
  e: seq('walk-e', 2), se: ['dir-se'], s: ['pose4', 'pose2', 'pose5', 'pose3'],
  sw: seq('walk-sw', 4), w: seq('walk-w', 4), nw: seq('walk-nw', 1),
  n: seq('walk-n', 1), ne: seq('walk-ne', 2),
}
const dirs = Object.keys(walk)
const sprites = [...Object.values(walk).flat(), 'dir-s']
const url = name => `${base}img/${name}.png`
;['dust', 'sparkle', 'notes', 'love', 'burst']
  .flatMap(n => seq(`fx-${n}`, 5))
  .forEach(n => { new Image().src = url(n) })

const svgImage = (id, x, y, w, h) =>
  `<image id="${id}" x="${x}" y="${y}" width="${w}" height="${h}" visibility="hidden"/>`

$('#walker').innerHTML = sprites.map(n => svgImage(n, -60, -90, 120, 120)).join('')
sprites.forEach(n => document.getElementById(n).setAttribute('href', url(n)))
// Effects go before the walker so they sit behind the characters
$('#walker').insertAdjacentHTML('beforebegin',
  svgImage('aura', -85, -110, 170, 160) +
  svgImage('tap', -95, -118, 190, 170) +
  svgImage('dust', -65, -12, 130, 46))

function showFx(id, frame) {
  const el = document.getElementById(id)
  if (frame && el.getAttribute('href') !== url(frame)) el.setAttribute('href', url(frame))
  el.setAttribute('visibility', frame ? 'visible' : 'hidden')
}

/* ---------- Polaroid and stop changes ---------- */
const sparkle = lottie.loadAnimation({
  container: $('#lottie'),
  renderer: 'svg',
  loop: false,
  autoplay: false,
  path: `${base}lottie/cute.json`,
})

let current = -1
function showPolaroid(i) {
  if (i === current) return
  current = i
  sparkle.goToAndPlay(0, true)
  $('#polaroid').classList.remove('flipped')
  $('#photo').style.backgroundImage = `url(${base}img/${i + 1}.jpeg)`
  $('#polaroid small').textContent = 'Tap to flip'
  $('#polaroid .back').textContent = stops[i].note
  gsap.fromTo('#polaroid', { y: -250, rotation: -20 }, { y: 0, rotation: -4, duration: 0.7, ease: 'back.out' })
}
$('#polaroid').addEventListener('click', e => e.currentTarget.classList.toggle('flipped'))

/* ---------- main scroll ---------- */
const props = ['☕', '🛍️', '🍗', '🏎️', '🎮', '🕹️', '🍦', '🌇', '❤️']
const sky = gsap.utils.interpolate(['#bfe3ff', '#ffe3d8', '#ff9e80', '#6b4a8b', '#1b1a3a'])

function draw(progress) {
  const p = at(0.03 + progress * 0.94)
  const i = Math.round(progress * (stops.length - 1))
  const stop = stops[i]

  $('#train').setAttribute('transform', `translate(${p.x} ${p.y})`)
  $('#map').setAttribute('viewBox', `${p.x - 120} ${p.y - 120} 240 240`)
  $('#card small').textContent = stop.time
  $('#card h2').textContent = stop.place
  $('#card p').textContent = stop.note
  $('#prop').textContent = props[i]
  showPolaroid(i)

  document.body.style.backgroundColor = sky(progress)
  gsap.set('#sun', { y: progress * innerHeight, opacity: 1 - progress })
  gsap.set('#moon', { y: (1 - progress) * 200, opacity: gsap.utils.clamp(0, 1, (progress - 0.6) * 3) })
  gsap.set(['#stars', '#flies'], { opacity: gsap.utils.clamp(0, 1, (progress - 0.65) * 3) })

  hearts.forEach((h, n) => {
    if (progress >= n / (stops.length - 1) - 0.02 && !h.classList.contains('on')) {
      h.classList.add('on')
      gsap.from(h, { scale: 3, duration: 0.4, ease: 'back.out' })
    }
  })
}

ScrollTrigger.create({
  trigger: '#scroll',
  start: 'top top',
  end: 'bottom bottom',
  onUpdate: self => draw(self.progress),
})
draw(0)

/* ---------- walking animation ---------- */
const auras = ['sparkle', 'notes', 'sparkle', 'notes', 'notes', 'notes', 'love', 'love', 'love']
let lastScroll = 0, phase = 0, shown

gsap.ticker.add((time, ms) => {
  const move = lenis.scroll - lastScroll
  lastScroll = lenis.scroll
  const moving = Math.abs(move) > 0.3
  let name = 'dir-s'

  if (moving) {
    phase += Math.min(Math.abs(move) / 45, ms / 140) // lower 140 = faster steps
    const distance = $('#scroll').offsetHeight - innerHeight
    const f = 0.03 + gsap.utils.clamp(0, 1, lenis.scroll / distance) * 0.94
    const a = at(f - 0.005), b = at(f + 0.005), way = Math.sign(move)
    const angle = Math.atan2((b.y - a.y) * way, (b.x - a.x) * way)
    const set = walk[dirs[(Math.round(angle / (Math.PI / 4)) + 8) % 8]]
    name = set[Math.floor(phase) % set.length]
  }

  if (name !== shown) {
    if (shown) document.getElementById(shown).setAttribute('visibility', 'hidden')
    document.getElementById(name).setAttribute('visibility', 'visible')
    shown = name
  }

  const tick = Math.floor(time * 6) % 5 + 1
  showFx('aura', `fx-${auras[current]}-${tick}`)
  showFx('dust', moving && `fx-dust-${tick}`)
  const lift = moving ? Math.abs(Math.sin(phase * Math.PI / 2)) * 5 : 0
  $('#walker').setAttribute('transform', `translate(0 ${-lift})`)
})

/* ---------- sound and boarding ---------- */
const sound = (file, options) =>
  new Howl({ src: [`${base}audio/${file}.mp3`], ...options })
const music = sound('bgm', { loop: true, volume: 0.4 })
const whistle = sound('whistle', { volume: 0.7 })
const clack = sound('clack', { loop: true, volume: 0.3 })
const crickets = sound('crickets', { loop: true, volume: 0 })

history.scrollRestoration = 'manual'
scrollTo(0, 0)
lenis.stop()

const board = $('#board')
let pressed = 0
const release = () => { pressed = 0; board.classList.remove('holding') }

board.addEventListener('contextmenu', e => e.preventDefault())
board.addEventListener('pointerdown', () => { pressed = Date.now(); board.classList.add('holding') })
board.addEventListener('pointercancel', release)
board.addEventListener('pointerleave', release)
board.addEventListener('pointerup', () => {
  const held = pressed && Date.now() - pressed >= 1000
  release()
  if (!held) return

  whistle.play(); music.play(); crickets.play()
  board.hidden = true
  $('#mute').hidden = false
  gsap.to('.left', { xPercent: -100, duration: 1.5, delay: 0.5 })
  gsap.to('.right', { xPercent: 100, duration: 1.5, delay: 0.5, onComplete: () => {
    $('#intro').remove()
    lenis.start()
  } })
})

let stopClack
lenis.on('scroll', () => {
  if (lenis.isStopped) return
  if (!clack.playing()) clack.play()
  clearTimeout(stopClack)
  stopClack = setTimeout(() => clack.pause(), 200)
  crickets.volume(gsap.utils.clamp(0, 0.5, (lenis.progress - 0.65) * 2))
})

let muted = false
$('#mute').addEventListener('click', () => {
  muted = !muted
  Howler.mute(muted)
  $('#mute').textContent = muted ? '🔇' : '🔊'
})

/* ---------- ending and keepsake ---------- */
$('#keepsake').innerHTML = `
  <h2>${invite.name}'s Ticket</h2>
  <p>${day} • Wear: ${invite.outfit}</p>
  ${stops.map(s => `<div>♥ ${s.time} ${s.place}</div>`).join('')}
  <p>See you at ${invite.pickup} ❤️</p>`

let ticketImage
const makeImage = () => toBlob($('#keepsake'), { pixelRatio: 2 })

ScrollTrigger.create({
  trigger: '#end',
  start: 'top bottom',
  end: 'bottom bottom',
  onUpdate: async ({ progress }) => {
    const p = at(0.97)
    const zoom = gsap.utils.interpolate(
      [p.x - 120, p.y - 120, 240, 240],
      [-20, -40, 440, 440],
      gsap.utils.clamp(0, 1, progress * 2)
    )
    $('#map').setAttribute('viewBox', zoom.join(' '))
    $('#track').classList.toggle('done', progress > 0.4)
    gsap.set('#final', { autoAlpha: gsap.utils.clamp(0, 1, (progress - 0.65) * 4) })
    gsap.set(['#card', '#polaroid', '#ticket', '#lottie'], { autoAlpha: progress > 0.05 ? 0 : 1 })
    if (progress > 0.9 && !ticketImage) ticketImage = await makeImage()
  },
})

$('#save').addEventListener('click', async () => {
  const blob = ticketImage || await makeImage()
  const file = new File([blob], 'our-date.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch(() => {})
  } else {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = file.name
    link.click()
  }
})

/* ---------- tap reactions ---------- */
function puff(el, icon) {
  const r = el.getBoundingClientRect()
  for (let i = 0; i < 5; i++) {
    const bit = document.createElement('span')
    bit.className = 'puff'
    bit.textContent = icon
    bit.style.left = `${r.x + r.width / 2}px`
    bit.style.top = `${r.y}px`
    document.body.append(bit)
    gsap.to(bit, { x: gsap.utils.random(-40, 40), y: gsap.utils.random(-90, -40), scale: 1.8, opacity: 0, delay: i * 0.08, duration: 1, onComplete: () => bit.remove() })
  }
}

$('#train').addEventListener('click', () => {
  puff($('#walker'), '💗')
  gsap.fromTo('#prop', { y: 0 }, { y: -12, duration: 0.2, yoyo: true, repeat: 1, overwrite: true })
  const state = { f: 1 }
  gsap.to(state, {
    f: 5, duration: 0.7, ease: 'none',
    onUpdate: () => showFx('tap', `fx-burst-${Math.round(state.f)}`),
    onComplete: () => showFx('tap'),
  })
})

addEventListener('pointerdown', () => {
  gsap.utils.toArray('#flies i').forEach(fly => {
    gsap.to(fly, { x: gsap.utils.random(-120, 120), y: gsap.utils.random(-120, 120), duration: 0.5, yoyo: true, repeat: 1, overwrite: true })
  })
})

const startButton = $('#board')
startButton.disabled = true
startButton.textContent = 'Loading…'

const needed = [...sprites, ...['dust', 'sparkle', 'notes', 'love', 'burst'].flatMap(n => seq(`fx-${n}`, 5))]
Promise.all(needed.map(name => {
  const image = new Image()
  image.src = url(name)
  return image.decode().catch(() => console.warn('Image failed:', name))
})).then(() => {
  startButton.disabled = false
  startButton.textContent = 'Hold to Start 🎫'
})