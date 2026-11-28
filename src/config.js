/**
 * EDIT THIS FILE to change what the panels show.
 * Anything left empty ('' or []) is simply hidden, so nothing looks broken.
 * Content below comes from your portfolio website and from what you told me.
 */
export default {
    name: 'G Nitheesh',
    role: 'Web Developer',
    tagline: 'Learning. Building. Shipping.',
    summary: 'A B.Tech IT student who builds for the web, one project at a time.',
    about: 'I build with HTML, CSS and JavaScript, and I am learning Python to grow into full-stack. I also work with C, C#, Git, GitHub and VS Code.',
    objective: 'To grow into a full-stack developer by building real projects and shipping them.', // edit freely
    education: {
        degree: 'B.Tech Information Technology',
        college: 'IFET College of Engineering'
    },

    // Shown in the About panel
    skills: ['HTML', 'CSS', 'JavaScript', 'Python', 'C', 'Java'],

    contact: {
        email: 'gnitheesh2315@gmail.com',
        linkedin: 'https://www.linkedin.com/in/nitheesh-g-9757543a2',
        github: 'https://github.com/nitheesh2315',
        // Put your resume PDF at static/assets/resume.pdf and the button appears automatically
        resume: 'assets/resume.pdf'
    },

    // Opened when the TV is clicked
    portfolioUrl: 'https://nitheesh2315.github.io/nitheesh-portfolio/',

    // Music for the speaker (Google Home on the coffee table). Nothing plays until the visitor clicks play.
    // Put your audio file in static/assets/music/ and list it here, e.g.
    // { title: 'My song', src: 'assets/music/my-song.mp3' }
    music: [
        { title: 'Thuli Thuli Mazhaiyaai', src: 'assets/music/thuli-thuli-mazhaiyaai.mp3' }
    ],
    // true = the song starts when the visitor clicks "Enter Studio" (browsers only allow sound after a click)
    musicStartsOnEnter: true,
    // a single song repeats forever; several songs play one after another in a loop

    // Monitor -> Projects. Add a new project by copying one block.
    // image: 'assets/projects/name.jpg' (put the file in static/assets/projects/)
    projects: [
        {
            title: 'MGR Bricks',
            description: 'A real-world bricks business turned into a website, WhatsApp ordering and a brand.',
            tech: ['Web', 'Framer', 'Branding'],
            image: '', live: '', github: ''
        },
        {
            title: 'AI Interview Coach',
            description: 'Voice answer to transcript, speaking analysis, answer evaluation and improvement tips.',
            tech: ['HTML', 'CSS', 'JavaScript'],
            image: '', live: '', github: ''
        },
        {
            title: 'Clustering-Based Segmentation',
            description: 'Unsupervised segmentation using hierarchical clustering.',
            tech: ['Python', 'Clustering'],
            image: '', live: '', github: ''
        },
        {
            title: 'GitHub Profile Changer',
            description: 'A creative GitHub profile built from my own work and story.',
            tech: ['GitHub', 'Markdown'],
            image: '', live: '', github: 'https://github.com/nitheesh2315'
        },
        {
            title: 'Personal Portfolio Website',
            description: 'My personal portfolio website.',
            tech: ['HTML', 'CSS', 'JavaScript'],
            image: '', live: 'https://nitheesh2315.github.io/nitheesh-portfolio/', github: ''
        },
        {
            title: 'Interactive 3D Room Portfolio',
            description: 'This website: a 3D room you can look around, built on Three.js.',
            tech: ['Three.js', 'JavaScript', 'GSAP'],
            image: '', live: '', github: ''
        }
    ],

    // Skills panel. Only write levels/descriptions that are true for you.
    skillWall: [
        { name: 'HTML', description: 'I build my websites and projects with it.', level: '' },
        { name: 'CSS', description: 'I build my websites and projects with it.', level: '' },
        { name: 'JavaScript', description: 'I build my websites and projects with it.', level: '' },
        { name: 'Python', description: 'Used in my clustering-based segmentation project.', level: 'Currently learning' },
        { name: 'Java', description: '', level: '' },
        { name: 'C', description: 'One of the languages I work with.', level: '' },
        { name: 'React', description: '', level: '' },
        { name: 'Three.js', description: 'Used to customize this 3D room portfolio.', level: '' },
        { name: 'GitHub', description: 'Version control and my GitHub profile project.', level: '' },
        { name: 'MySQL', description: '', level: '' }
    ],

    // Achievements panel. Add certificates with an image to enable the preview.
    achievements: [
        { title: 'Python Internship', type: 'Internship', description: '', image: '' }
    ]
}
