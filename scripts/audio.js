// ===== JS-AUDIO LOGIC =====

const hoverSound = document.querySelector('.hover-sound');
const clickSound = document.querySelector('.click-sound');
const toggleOnSound = document.querySelector('.sound-on');

const soundBtn = document.querySelector('.sound-btn');
const errorSound = document.querySelector('.error-sound');

// LOAD SAVED SOUND SETTING
let soundOn = localStorage.getItem('platos_sound') === 'on';

function playSound(sound) {
    if (!soundOn) return;

    const now = Date.now();
    if (now - (sound.lastPlayed || 0) < 100) return;
    sound.lastPlayed = now;

    sound.currentTime = 0;
    sound.play().catch(() => {});
}

function hoverSoundFx() {
    document.addEventListener('mouseover', (event) => {
        const button = event.target.closest('button');
        if (!button) return;

        if (button.contains(event.relatedTarget)) return;

        playSound(hoverSound);
    });
}

function clickSoundFx() {
    document.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;

        if (button === soundBtn) return;

        playSound(clickSound);
    });
}

function toggleSound() {
    soundOn = !soundOn;

    soundBtn.textContent = soundOn ? 'Sound On' : 'Sound Off';
    localStorage.setItem('platos_sound', soundOn ? 'on' : 'off');

    if (soundOn) {
        toggleOnSound.currentTime = 0.2;
        toggleOnSound.play().catch(() => {});
    }
}

soundBtn.addEventListener('click', toggleSound);

// SHOW SAVED SOUND SETTING ON LOAD
soundBtn.textContent = soundOn ? 'Sound On' : 'Sound Off';

hoverSoundFx();
clickSoundFx();