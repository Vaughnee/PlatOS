// KEYBOARD SHORTCUTS 
const platemate_shortcuts = [
    { key: "A", action: "OS View" },
    { key: "S", action: "Story View" },
    { key: "D", action: "PlateMate" },
    { key: "Q", action: "Sound" },
    { key: "W", action: "Theme" }
];

function shortcutsHTML() {
    return platemate_shortcuts.map((shortcut) => `
        <div class="keybind">
            <span><kbd>ALT</kbd><kbd>${shortcut.key}</kbd></span>
            ${shortcut.action}
        </div>
    `).join("");
}

// PLATEMATE RENDERER
function platemateViewRenderer() {
    document.querySelector('.js-content-renderer').innerHTML = `
        <div class="platemate_card">
            <div class="terminal">
                <div class="term-log" id="term-log" role="log" aria-live="polite"></div>
                <form class="term-line" id="term-form">
                    <label class="term-prompt" for="term-input">plat&gt;</label>
                    <input id="term-input" type="text" autocomplete="off" spellcheck="false" autocapitalize="off">
                </form>
            </div>

            <div class="keybinds">
                <h4>Keyboard Shortcuts</h4>
                <div class="keybind-list">${shortcutsHTML()}</div>
            </div>
        </div>
    `;

    platemateSetup();
}

// PLATEMATE CONVERSATION (LOCALSTORAGE)
let platemate_chat = JSON.parse(localStorage.getItem('platos_platemate_chat')) || [];

function clearChat() {
    platemate_chat = [];
    localStorage.removeItem('platos_platemate_chat');
    document.querySelector('#term-log').innerHTML = "";
}

// PLATEMATE JS COMMAND LOGICS
const platemate_commands = {
    "/clear": {
        meaning: "Clears the terminal.",
        run: () => clearChat()
    },

    "/help": {
        meaning: "Shows all the commands.",
        run: () => "Available commands:" + Object.keys(platemate_commands).map((command) => `\n${command} - ${platemate_commands[command]["meaning"]}`).join("")
    },

    "/History": {
        meaning: "Tells the History of PlatOS",
        run: () => "We always wondered how Operating Systems work. It's complex, it's hidden, it requires complicated workarounds just to understand how it works. So we came up with PlatOS, simulating Operating Systems through the demonstration of dishwashing. Until we realized something, what if we turned this into a practical innovative idea? Turning this mini operating system simulator into a functional remote dishwashing machine software?"
    },

    "/Techstack": {
        meaning: "What techstack we use and why?",
        run: () => "For PlatOS, we resorted into using vanilla HTML, CSS, and JavaScript. We figured it would be coherent with our current technical capabilities, we also used JavaScript in order to utilize a very important feature for our project: LocalStorage. Why LocalStorage? Because our system tracks the batches that are finished."
    },

    "/FCFS": {
        meaning: "Definition of FCFS",
        run: () => "FCFS in operating system is a queuing process in which it chooses which process should be accomplished first, primarily with the basis of it's arrival time. In our software specifically, FCFS may be compared to washing the first dish that came into the queuing section."
    },

    "/SJF": {
        meaning: "Definition of SJF",
        run: () => "SJF in operating system refers to selecting the process to be accomplished first based on the least amount of burst time. In our software, it can be compared to washing the dishes that only requires the most minimum effort. Most of the time, it's mugs."
    },

    "/PRIORITY": {
        meaning: "Definition of PRIORITY",
        run: () => "In Operating Systems, Priority Scheduling is the selection of process based on it's priority numbering, the least number has to be prioritized first, then the system will then choose which has the least burst time. In our software, Priority Scheduling is like washing the dishes that your mother urgently needs. You start washing the spatula first because your mom needs it for cooking."
    },

    "/ROUND_ROBIN": {
        meaning: "Definition of ROUND ROBIN",
        run: () => "Round Robin in our system refers to the fixed amount of time each processes should be accomodated, it repeats back to the first process until all processes are at 0. In our dishwashing analogy: Each batches of dishes, say for example we have a quantum time of 3, will get 3 max amount of time, and then the next batch will be washed with the same amount of time. And it repeats until all the dishes from each batches are clean"
    },

    "/Non-preemptive": {
        meaning: "Definiton of Non-Preemptive",
        run: () => "Nonpreemptive is basically allowing the first process to be completed until the next one can be accomodated. In dishwashing analogy, it's allowing the first batch to be washed clean first before the next dish's turn"
    },

    "/Preemptive": {
        meaning: "Definiton of Preemptive",
        run: () => "Preemptive is allowing another process with the shortest time and higher priority even while the first process is active. The first process pauses to give way to that next process, after that, the first process can comtinue. In dishwashing analogy, it's allowing a spoon to be processed first even though the large spatula is being processed"
    },

    "/arrival_time": {
        meaning: "Definition of Arrival Time",
        run: () => "Arrival Time in Operating System concepts is the process' time of arrival in the queue. In simple analogy: What came the earliest among the dishes?"
    },

    "/burst_time": {
        meaning: "Definition of Burst Time",
        run: () => "Burst time is the time it takes for a process to be processed. In simple analogy: Which mode makes dishwashing the fastest?"
    },

    "/completion_time": {
        meaning: "Definition of Completion Time",
        run: () => "Completion time refers to the time a process has accomplished processing. In simple analogy: When did you complete washing a specific dish"
    },

    "/turnaround_time": {
        meaning: "Definition of Turnaround Time",
        run: () => "Turnaround time refers to the total amount time a process has spent time in the system. In dishwashing analogy, it refers to how much time a particular kitchenware spent time in the dishwashing machine"
    },

    "/waiting_time": {
        meaning: "Definition of Waiting Time",
        run: () => "Waiting time refers to the time a process took time to wait before being processed. In simple analogy: How long did the next dish wait to be washed while the previous one is being washed."
    }
};

const platemate_welcome_text = "Welcome to PlateMate your terminal buddy!";

// PLATEMATE SET UP
function platemateSetup() {
    const term_log = document.querySelector('#term-log');
    const term_form = document.querySelector('#term-form');
    const term_input = document.querySelector('#term-input');

    if (!term_log || !term_form || !term_input) {
        return; // the PlateMate view is not on the screen
    }

    const welcome_p = document.createElement('p');
    welcome_p.className = "term-welcome";
    term_log.parentNode.insertBefore(welcome_p, term_log);
    startWelcomeTyping(welcome_p);

    // show the saved conversation
    for (const line of platemate_chat) {
        printLine(line.text, line.type, false);
    }

    // pressing Enter runs the command
    term_form.addEventListener('submit', (event) => {
        event.preventDefault(); // stops the page from reloading

        const typed_text = term_input.value.trim();
        term_input.value = "";

        if (typed_text !== "") {
            runCommand(typed_text);
        }
    });

    term_input.focus();
}

// WELCOME TEXT
function startWelcomeTyping(welcome_p) {
    let letters_shown = 0;

    function typeNextLetter() {

        if (!document.body.contains(welcome_p)) {
            return;
        }

        letters_shown++;
        welcome_p.textContent = platemate_welcome_text.slice(0, letters_shown);

        if (letters_shown < platemate_welcome_text.length) {
            setTimeout(typeNextLetter, 80);
        }
    }

    typeNextLetter();
}
// RUN COMMAND
function runCommand(typed_text) {
    printLine(`User> ${typed_text}`, "term-user");

    // finds the command no matter how it is typed (/fcfs, /FCFS, /History, /history)
    const command = Object.keys(platemate_commands)
        .find((key) => key.toLowerCase() === typed_text.toLowerCase());

    if (command) {
        const output = platemate_commands[command]["run"]();

        if (output) {
            printLine(output, "term-bot");
        }
    } else {
        printLine(`PlateMate: Unknown command: ${typed_text}. Type /help to see all commands.`, "term-bot");
    }
}

// ========== PRINT ONE LINE IN THE TERMINAL ==========
// type is "term-user" (white) or "term-bot" (yellow)
function printLine(text, type, save = true) {
    const term_log = document.querySelector('#term-log');
    const line = document.createElement('div');

    line.className = `term-msg ${type}`;
    line.textContent = text; // textContent is safe, typed "<" can't break the page
    term_log.appendChild(line);

    // keep the newest line in view
    term_log.scrollTop = term_log.scrollHeight;

    // save every new line (the restored ones are not saved again)
    if (save) {
        platemate_chat.push({ text, type });
        localStorage.setItem('platos_platemate_chat', JSON.stringify(platemate_chat));
    }
}

const plateMateBtn = document.querySelector('.platemate-pop-up');
const helpText = document.getElementById('help-text');

const TEXT = "Click to get help";

let typingInterval;
let hoverInterval;

function typeText() {
    clearInterval(typingInterval);

    let index = 0;
    helpText.textContent = "";

    typingInterval = setInterval(() => {

        if (index >= TEXT.length) {
            clearInterval(typingInterval);
            return;
        }

        helpText.textContent += TEXT.charAt(index);
        index++;

    }, 80);
}

// Play once on load
typeText();

plateMateBtn.addEventListener("mouseenter", () => {

    clearInterval(hoverInterval);
    clearInterval(typingInterval);

    typeText();

    hoverInterval = setInterval(() => {
        typeText();
    }, 2000);

});

plateMateBtn.addEventListener("mouseleave", () => {

    clearInterval(hoverInterval);
    clearInterval(typingInterval);

});