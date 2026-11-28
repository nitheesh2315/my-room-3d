import * as THREE from 'three'

import Experience from './Experience.js'

/**
 * Hover + click on the screens of the room (monitor, laptop, TV).
 * A click is ignored if the pointer moved (so dragging to look around still works).
 */
export default class Interaction
{
    constructor(_targets, _callbacks)
    {
        this.experience = new Experience()
        this.element = this.experience.targetElement
        this.targets = _targets // [{ key, label, getMesh }]
        this.callbacks = _callbacks // { onHover(target | null, event), onSelect(target) }

        this.enabled = false
        this.raycaster = new THREE.Raycaster()
        this.pointer = new THREE.Vector2()
        this.down = null

        this.element.addEventListener('pointermove', (_event) => this.onMove(_event))
        this.element.addEventListener('pointerleave', () => this.callbacks.onHover(null))
        this.element.addEventListener('pointerdown', (_event) =>
        {
            this.down = { x: _event.clientX, y: _event.clientY, time: performance.now() }
        })
        this.element.addEventListener('pointerup', (_event) => this.onUp(_event))
    }

    pick(_event)
    {
        const bounds = this.element.getBoundingClientRect()
        this.pointer.x = ((_event.clientX - bounds.left) / bounds.width) * 2 - 1
        this.pointer.y = - ((_event.clientY - bounds.top) / bounds.height) * 2 + 1
        this.raycaster.setFromCamera(this.pointer, this.experience.camera.instance)

        const meshes = []
        for(const _target of this.targets)
        {
            const mesh = _target.getMesh()
            if(mesh)
            {
                mesh.userData.interactionKey = _target.key
                meshes.push(mesh)
            }
        }

        const hits = this.raycaster.intersectObjects(meshes, false)
        if(!hits.length)
            return null

        const key = hits[0].object.userData.interactionKey
        return this.targets.find((_target) => _target.key === key) || null
    }

    onMove(_event)
    {
        if(!this.enabled || _event.buttons)
            return

        this.callbacks.onHover(this.pick(_event), _event)
    }

    onUp(_event)
    {
        const down = this.down
        this.down = null

        if(!this.enabled || !down)
            return

        const moved = Math.hypot(_event.clientX - down.x, _event.clientY - down.y)
        if(moved > 6 || performance.now() - down.time > 600)
            return

        const target = this.pick(_event)
        if(target)
            this.callbacks.onSelect(target)
    }
}
