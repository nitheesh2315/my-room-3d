import * as THREE from 'three'

import Experience from './Experience.js'

// Plays a video on the big TV (replaces the old bouncing logo)
export default class TvVideo
{
    constructor()
    {
        this.experience = new Experience()
        this.scene = this.experience.scene

        // TV screen placement (tweak these if the video is slightly off the TV)
        this.settings = {
            source: 'assets/tvVideo.mp4',
            position: { x: 4.2, y: 2.663, z: 1.819 },
            width: 4.2,           // size along the wall
            videoRatio: 1914 / 886 // width / height of the video
        }

        this.setModel()
    }

    setModel()
    {
        this.model = {}

        // Video element
        this.model.element = document.createElement('video')
        this.model.element.muted = true
        this.model.element.loop = true
        this.model.element.controls = false
        this.model.element.playsInline = true
        this.model.element.autoplay = true
        this.model.element.src = this.settings.source
        this.model.element.play()

        // Texture
        this.model.texture = new THREE.VideoTexture(this.model.element)
        this.model.texture.encoding = THREE.sRGBEncoding

        // Material
        this.model.material = new THREE.MeshBasicMaterial({
            map: this.model.texture
        })

        // Plane (same orientation as the old logo plane)
        const height = this.settings.width / this.settings.videoRatio
        this.model.geometry = new THREE.PlaneGeometry(this.settings.width, height, 1, 1)
        this.model.geometry.rotateY(- Math.PI * 0.5)

        this.model.mesh = new THREE.Mesh(this.model.geometry, this.model.material)
        this.model.mesh.position.set(
            this.settings.position.x,
            this.settings.position.y,
            this.settings.position.z
        )
        this.scene.add(this.model.mesh)
    }

    update()
    {
    }
}
