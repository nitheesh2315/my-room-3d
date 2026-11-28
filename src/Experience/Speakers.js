import * as THREE from 'three'

import Experience from './Experience.js'
import audioState from './audioState.js'

/**
 * Two neon floor-standing speakers next to the sofa.
 * The neon glows, the woofers pump and sound rings spread out in time with the music.
 */
export default class Speakers
{
    constructor()
    {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.items = []

        // Only affects the speakers (the room itself is baked and ignores lights)
        this.scene.add(new THREE.HemisphereLight(0xb8c7ff, 0x3a2412, 1.15))
        const sun = new THREE.DirectionalLight(0xffe0b0, 1.1)
        sun.position.set(-4, 7, 6)
        this.scene.add(sun)

        this.glowTexture = this.createGlowTexture()

        this.add({ x: -1.15, z: -0.35, rotation: -1.37, neon: '#29d7ff' })
        this.add({ x: -1.15, z: 4.05, rotation: -1.77, neon: '#ff3da8' })
    }

    createGlowTexture()
    {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 128
        const context = canvas.getContext('2d')
        const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
        gradient.addColorStop(0, 'rgba(255,255,255,1)')
        gradient.addColorStop(0.4, 'rgba(255,255,255,0.35)')
        gradient.addColorStop(1, 'rgba(255,255,255,0)')
        context.fillStyle = gradient
        context.fillRect(0, 0, 128, 128)
        return new THREE.CanvasTexture(canvas)
    }

    add({ x, z, rotation, neon })
    {
        const neonColour = new THREE.Color(neon)
        const group = new THREE.Group()
        group.position.set(x, 0, z)
        group.rotation.y = rotation

        const cabinetMaterial = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.55, metalness: 0.15 })
        const baffleMaterial = new THREE.MeshStandardMaterial({ color: 0x20232b, roughness: 0.7 })
        const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.9 })
        const neonMaterial = new THREE.MeshBasicMaterial({ color: neonColour.clone(), toneMapped: false })

        const add = (_geometry, _material, _x, _y, _z, _parent = group) =>
        {
            const mesh = new THREE.Mesh(_geometry, _material)
            mesh.position.set(_x, _y, _z)
            _parent.add(mesh)
            return mesh
        }

        // Body
        const cabinet = add(new THREE.BoxGeometry(0.56, 1.5, 0.46), cabinetMaterial, 0, 0.81, 0)
        add(new THREE.BoxGeometry(0.62, 0.06, 0.52), rubberMaterial, 0, 0.03, 0)
        add(new THREE.BoxGeometry(0.5, 1.36, 0.012), baffleMaterial, 0, 0.81, 0.236)

        // Drivers: [y, surround radius, cone radius, neon ring radius]
        const woofers = []
        for(const [y, surround, cone, ring] of [[0.5, 0.185, 0.16, 0.215], [1.02, 0.115, 0.095, 0.14], [1.3, 0.06, 0.045, 0.085]])
        {
            const driver = new THREE.Group()
            driver.position.set(0, y, 0.242)
            group.add(driver)

            add(new THREE.TorusGeometry(surround, surround * 0.09, 12, 48), rubberMaterial, 0, 0, 0, driver)
            const coneMesh = add(new THREE.CylinderGeometry(cone * 0.4, cone, cone * 0.45, 40), rubberMaterial, 0, 0, -cone * 0.18, driver)
            coneMesh.rotation.x = Math.PI / 2
            const cap = add(new THREE.SphereGeometry(cone * 0.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), baffleMaterial, 0, 0, -cone * 0.05, driver)
            cap.rotation.x = Math.PI / 2
            const neonRing = add(new THREE.TorusGeometry(ring, 0.011, 12, 64), neonMaterial, 0, 0, 0.004, driver)

            woofers.push({ driver, neonRing, isWoofer: y === 0.5 })
        }

        // Neon frame around the front
        for(const [w, h, px, py] of [[0.012, 1.46, -0.275, 0.81], [0.012, 1.46, 0.275, 0.81], [0.56, 0.012, 0, 1.545], [0.56, 0.012, 0, 0.075]])
            add(new THREE.BoxGeometry(w, h, 0.012), neonMaterial, px, py, 0.236)

        // Soft glow in front of the speaker
        const glowMaterial = new THREE.SpriteMaterial({ map: this.glowTexture, color: neonColour, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })
        const glow = new THREE.Sprite(glowMaterial)
        glow.scale.set(1.5, 2.4, 1)
        glow.position.set(0, 0.85, 0.35)
        group.add(glow)

        // Neon light spilling on the floor
        const floorGlowMaterial = new THREE.MeshBasicMaterial({ map: this.glowTexture, color: neonColour, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
        const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), floorGlowMaterial)
        floorGlow.rotation.x = - Math.PI / 2
        floorGlow.position.set(0, 0.03, 0.55)
        group.add(floorGlow)

        // Sound rings
        const ripples = []
        for(let i = 0; i < 3; i++)
        {
            const material = new THREE.MeshBasicMaterial({ color: neonColour, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.22, 64), material)
            ring.position.set(0, 0.52, 0.3)
            ring.visible = false
            group.add(ring)
            ripples.push({ ring, material, birth: -10 })
        }

        this.scene.add(group)
        this.items.push({ group, cabinet, neonColour, neonMaterial, glowMaterial, floorGlowMaterial, woofers, ripples, lastRipple: 0, nextRipple: 0 })
    }

    get meshes()
    {
        return this.items.map((_item) => _item.cabinet)
    }

    update()
    {
        const time = performance.now() / 1000
        const bass = audioState.bass
        const level = audioState.level
        const playing = audioState.playing

        for(const item of this.items)
        {
            // Neon: gentle breathing when idle, strong pulse with the music
            const idle = 0.5 + Math.sin(time * 1.4) * 0.08
            const glow = Math.min(1.6, idle + level * 0.9 + bass * 0.7)

            item.neonMaterial.color.copy(item.neonColour).multiplyScalar(glow)
            item.glowMaterial.opacity = 0.1 + glow * 0.18
            item.floorGlowMaterial.opacity = 0.15 + glow * 0.32

            // Woofer pumping
            for(const woofer of item.woofers)
            {
                const amount = woofer.isWoofer ? bass : bass * 0.4
                woofer.driver.position.z = 0.242 + amount * 0.02
                woofer.driver.scale.setScalar(1 + amount * 0.05)
            }
            item.group.scale.setScalar(1 + bass * 0.01)

            // Sound rings on strong beats
            if(playing && bass > 0.5 && time - item.lastRipple > 0.4)
            {
                const ripple = item.ripples[item.nextRipple]
                ripple.birth = time
                item.nextRipple = (item.nextRipple + 1) % item.ripples.length
                item.lastRipple = time
            }
            for(const ripple of item.ripples)
            {
                const age = (time - ripple.birth) / 1.3
                if(age >= 0 && age < 1)
                {
                    ripple.ring.visible = true
                    ripple.ring.scale.setScalar(1 + age * 4)
                    ripple.material.opacity = (1 - age) * 0.5
                }
                else
                {
                    ripple.ring.visible = false
                }
            }
        }
    }
}
