import * as THREE from 'three'

import Experience from './Experience.js'
import audioState from './audioState.js'

/**
 * While the music plays, the desk monitor shows a "now playing" screen with an equalizer.
 * When the music is paused the monitor goes back to the portfolio video.
 */
export default class MusicVisual
{
    constructor(_audio, _getTitle)
    {
        this.experience = new Experience()
        this.audio = _audio
        this.getTitle = _getTitle
        this.active = false
        this.rotation = 0

        this.canvas = document.createElement('canvas')
        this.canvas.width = 1024
        this.canvas.height = 512
        this.context = this.canvas.getContext('2d')

        this.texture = new THREE.CanvasTexture(this.canvas)
        this.texture.encoding = THREE.sRGBEncoding

        this.loop = this.loop.bind(this)
        this.audio.addEventListener('play', () => this.show())
        this.audio.addEventListener('pause', () => this.hide())
    }

    get screen()
    {
        const world = this.experience.world
        return world && world.pcScreen ? world.pcScreen : null
    }

    show()
    {
        if(!this.screen)
            return
        this.active = true
        this.screen.model.material.map = this.texture
        this.screen.model.material.needsUpdate = true
        requestAnimationFrame(this.loop)
    }

    hide()
    {
        this.active = false
        if(this.screen)
        {
            this.screen.model.material.map = this.screen.model.texture
            this.screen.model.material.needsUpdate = true
        }
    }

    loop()
    {
        if(!this.active)
            return
        this.draw()
        this.texture.needsUpdate = true
        requestAnimationFrame(this.loop)
    }

    draw()
    {
        const c = this.context
        const w = this.canvas.width
        const h = this.canvas.height
        const bass = audioState.bass
        const bars = audioState.bars
        const title = this.getTitle()
        this.rotation += 0.012 + bass * 0.03

        // Background
        const background = c.createLinearGradient(0, 0, w, h)
        background.addColorStop(0, '#0a1028')
        background.addColorStop(1, '#2b0f3d')
        c.fillStyle = background
        c.fillRect(0, 0, w, h)

        for(const [x, y, r, colour] of [[820, 120, 240 + bass * 140, '255,61,168'], [160, 430, 220 + bass * 120, '41,215,255']])
        {
            const glow = c.createRadialGradient(x, y, 0, x, y, r)
            glow.addColorStop(0, `rgba(${colour},${0.25 + bass * 0.2})`)
            glow.addColorStop(1, `rgba(${colour},0)`)
            c.fillStyle = glow
            c.fillRect(0, 0, w, h)
        }

        // Spinning record
        const cx = 215
        const cy = 256
        const radius = 150 + bass * 8
        c.save()
        c.translate(cx, cy)
        c.rotate(this.rotation)
        c.fillStyle = '#0b0b10'
        c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.fill()
        c.strokeStyle = 'rgba(255,255,255,0.07)'
        c.lineWidth = 1
        for(let r = 40; r < radius; r += 9) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke() }
        c.fillStyle = 'rgba(255,255,255,0.10)'
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, radius - 4, -0.3, 0.1); c.closePath(); c.fill()
        const label = c.createLinearGradient(-45, -45, 45, 45)
        label.addColorStop(0, '#ffb347')
        label.addColorStop(1, '#ff3da8')
        c.fillStyle = label
        c.beginPath(); c.arc(0, 0, 46, 0, Math.PI * 2); c.fill()
        c.fillStyle = '#0b0b10'
        c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill()
        c.restore()

        // Text
        c.textBaseline = 'alphabetic'
        c.fillStyle = '#ffb347'
        c.font = '700 22px Roboto, Arial, sans-serif'
        c.fillText('N O W   P L A Y I N G', 440, 150)

        let size = 54
        c.font = `700 ${size}px Roboto, Arial, sans-serif`
        while(c.measureText(title).width > 560 && size > 26)
        {
            size -= 2
            c.font = `700 ${size}px Roboto, Arial, sans-serif`
        }
        c.fillStyle = '#ffffff'
        c.fillText(title, 440, 150 + size + 8)

        // Equalizer
        const baseline = 395
        const barWidth = 11
        const gap = 6.5
        for(let i = 0; i < 32; i++)
        {
            const value = Math.min(1, bars[i] * 1.5)
            const barHeight = 6 + value * 120
            const x = 440 + i * (barWidth + gap)
            const bar = c.createLinearGradient(0, baseline, 0, baseline - barHeight)
            bar.addColorStop(0, '#29d7ff')
            bar.addColorStop(1, '#ff3da8')
            c.fillStyle = bar
            c.beginPath()
            c.roundRect ? c.roundRect(x, baseline - barHeight, barWidth, barHeight, 4) : c.rect(x, baseline - barHeight, barWidth, barHeight)
            c.fill()
        }

        // Progress
        const progress = this.audio.duration ? this.audio.currentTime / this.audio.duration : 0
        c.fillStyle = 'rgba(255,255,255,0.18)'
        c.fillRect(440, 430, 560 - 8, 5)
        c.fillStyle = '#ffb347'
        c.fillRect(440, 430, (560 - 8) * progress, 5)
    }
}
