// Shared live music levels (written by MusicAnalyser, read by the speakers and the monitor visualizer)
export default {
    playing: false,
    bass: 0,   // 0 - 1
    level: 0,  // 0 - 1
    bars: new Float32Array(32) // 0 - 1, low -> high frequencies
}
