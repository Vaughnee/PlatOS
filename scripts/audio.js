// ===== JS-AUDIO LOGIC =====

const hoverSound = document.querySelector('.hover-sound');
const clickSound = document.querySelector('.click-sound');
const toggleOnSound = document.querySelector('.sound-on');

const soundBtn = document.querySelector('.sound-btn');

let soundOn = false;

function playSound(sound) {
    if (soundOn) {
        sound.currentTime = 0;
        sound.play();
    }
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

soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;

    if (soundOn) {
        toggleOnSound.currentTime = 0.2;
        toggleOnSound.play();
    }
});

hoverSoundFx();
clickSoundFx();