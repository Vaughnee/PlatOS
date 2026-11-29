// ===== JS-AUDIO LOGIC =====

const hoverSound = document.querySelector('.hover-sound');
const clickSound = document.querySelector('.click-sound');
const toggleOnSound = document.querySelector('.sound-on');

const soundBtn = document.querySelector('.sound-btn');

function hoverSoundFx(event) {
    event.addEventListener('mouseenter', () => {
        if (soundOn) {
            hoverSound.currentTime = 0;
            hoverSound.play();
        }
    })
};

function clickSoundFx(event) {
    event.addEventListener('click', () => {
        if (soundOn) {
            clickSound.currentTime = 0;
            clickSound.play();
        } 
    })
};

let soundOn = false;

soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;

    if (soundOn) {
        toggleOnSound.currentTime = 0.2;
        toggleOnSound.play();
    }
});

// TRIGGERS

clickSoundFx(document.querySelector('.sound-btn'));
hoverSoundFx(document.querySelector('.sound-btn'));

// clickSoundFx(document.querySelector('.js-button-os-view'));
// hoverSoundFx(document.querySelector('.js-button-os-view'));

// clickSoundFx(document.querySelector('.js-button-terminal-view'));
// hoverSoundFx(document.querySelector('.js-button-terminal-view'));

// clickSoundFx(document.querySelector('.js-button-platemate-view'));
// hoverSoundFx(document.querySelector('.js-button-platemate-view'));

// NEW: the header's buttons are replaced every time a view renders, so the sounds above only worked
// on the very first buttons. The header itself is never replaced, so we listen on it instead.
const header = document.querySelector('.js-header');

// NEW: hover sound for any button inside the header, including buttons created later
// ("mouseover" is used because "mouseenter" does not bubble up to the header)
header.addEventListener('mouseover', (event) => {
    const button = event.target.closest('button');
    if (!button) return; // NEW: ignore the empty parts of the header

    // NEW: ignore moves inside the same button so the sound doesn't repeat
    if (button.contains(event.relatedTarget)) return;

    if (soundOn) {
        hoverSound.currentTime = 0;
        hoverSound.play();
    }
});

// NEW: click sound for any button inside the header (clicks bubble up from the button to the header)
header.addEventListener('click', (event) => {
    if (!event.target.closest('button')) return;

    if (soundOn) {
        clickSound.currentTime = 0;
        clickSound.play();
    }
});