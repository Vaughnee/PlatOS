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
                    <label class="term-prompt" for="term-input">You&gt;</label>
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

// FIRST MESSAGE: always the first line, it is not saved so /clear can't remove it
const platemate_first_message = "PlateMate> Hello i'm your PlateMate! im here to help you understand PlatOS by typing /help";

function clearChat() {
    platemate_chat = [];
    localStorage.removeItem('platos_platemate_chat');
    document.querySelector('#term-log').innerHTML = "";
    printLine(platemate_first_message, "term-bot", false);
}

// PLATEMATE JS COMMAND LOGICS
const platemate_commands = {
    "/clear": {
        meaning: "Clears the terminal.",
        run: () => clearChat()
    },
    
    "/help": {
        meaning: "Shows all the commands.",
        run: () => "PlateMate> Here are the available commands:" + Object.keys(platemate_commands).map((command) => `\n${command} - ${platemate_commands[command]["meaning"]}`).join("")
    },
    
    "/History": {
        meaning: "Explains the history and purpose of PlatOS.",
        run: () => "PlateMate> PlatOS began as an educational simulator designed to make Operating System concepts easier to understand through dishwashing. It explores how software manages processes and resources, while demonstrating the potential of applying these concepts to dishwashing machine management. PlatOS was the chosen name because it heavily uses dishwashing as the primary simulation of our system, a relatable activity in many people's lives."
    },
    
    "/Techstack": {
        meaning: "Explains the technologies used in PlatOS.",
        run: () => "PlateMate> PlatOS uses vanilla HTML, CSS, and JavaScript. HTML structures the interface, CSS handles its appearance, and JavaScript manages system behavior and scheduling simulations. LocalStorage stores completed batch records locally."
    },
    
    "/FCFS": {
        meaning: "Defines First Come, First Served scheduling.",
        run: () => "PlateMate> First Come, First Served (FCFS) executes processes in their order of arrival. In PlatOS, the batch of dishes that enters the queue first gets washed first."
    },
    
    "/SJF": {
        meaning: "Defines Shortest Job First scheduling.",
        run: () => "PlateMate> Shortest Job First (SJF) selects the process with the shortest burst time. In PlatOS, the batch requiring the least washing time gets processed first."
    },
    
    "/PRIORITY": {
        meaning: "Defines Priority Scheduling.",
        run: () => "PlateMate> Priority Scheduling selects processes according to their assigned priority. In PlatOS, a batch with a more urgent washing requirement gets processed first. A lower priority number represents a higher priority. In the context of dishwashing, an example would be a class cup usually being prioritized to be washed first."
    },
    
    "/ROUND_ROBIN": {
        meaning: "Defines Round Robin scheduling.",
        run: () => "PlateMate> Round Robin (RR) assigns each process a fixed time quantum. If a process remains unfinished, it returns to the queue to receive another turn. In PlatOS, each batch receives a limited washing time before the next batch is processed."
    },
    
    "/Non-preemptive": {
        meaning: "Defines non-preemptive scheduling.",
        run: () => "PlateMate> Non-preemptive scheduling allows a process to finish before another process can take over the CPU. In PlatOS, a batch continues washing until it is complete."
    },
    
    "/Preemptive": {
        meaning: "Defines preemptive scheduling.",
        run: () => "PlateMate> Preemptive scheduling allows an active process to be interrupted so another process can use the CPU. In PlatOS, a batch can temporarily pause to give another batch its turn."
    },
    
    "/arrival_time": {
        meaning: "Defines Arrival Time.",
        run: () => "PlateMate> Arrival Time is the moment a process enters the ready queue. In PlatOS, it represents when a batch of dishes arrives for processing."
    },
    
    "/burst_time": {
        meaning: "Defines Burst Time.",
        run: () => "PlateMate> Burst Time is the amount of CPU time a process requires for execution. In PlatOS, it represents the estimated time needed to wash a batch of dishes."
    },
    
    "/completion_time": {
        meaning: "Defines Completion Time.",
        run: () => "PlateMate> Completion Time is the moment a process finishes execution. In PlatOS, it represents when a batch of dishes has finished washing."
    },
    
    "/turnaround_time": {
        meaning: "Defines Turnaround Time.",
        run: () => "PlateMate> Turnaround Time is the total time between a process's arrival and completion. In PlatOS, it represents the entire time a batch spends in the system."
    },
    
    "/waiting_time": {
        meaning: "Defines Waiting Time.",
        run: () => "PlateMate> Waiting Time is the total time a process spends waiting in the ready queue. In PlatOS, it represents how long a batch waits before receiving CPU processing time."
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

    // the first message always comes first, then the saved conversation
    printLine(platemate_first_message, "term-bot", false);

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
    printLine(`You> ${typed_text}`, "term-user");

    // finds the command no matter how it is typed (/fcfs, /FCFS, /History, /history)
    const command = Object.keys(platemate_commands)
        .find((key) => key.toLowerCase() === typed_text.toLowerCase());

    if (command) {
        const output = platemate_commands[command]["run"]();

        if (output) {
            printLine(output, "term-bot");
        }
    } else {
        printLine(`PlateMate> Unknown command: ${typed_text}. Type /help to see all commands.`, "term-bot");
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