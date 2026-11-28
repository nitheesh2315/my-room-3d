import './style.css'
import Experience from './Experience/Experience.js'
import Ui from './ui/Ui.js'

window.experience = new Experience({
    targetElement: document.querySelector('.experience')
})

window.ui = new Ui()
