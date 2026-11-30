// ===== PLATEMATE JS-LOGIC =====
const platemate_commands = {
    "/clear": {
        meaning: "Clears the terminal.",
        run: () => {
            document.querySelector('#term-log').innerHTML = "";
        }
    },

    "/help": {
        meaning: "Shows all the commands.",
        run: () => {
            let help_text = "Available commands:";

            for (const command in platemate_commands) {
                help_text += `\n${command} - ${platemate_commands[command]["meaning"]}`;
            }

            return help_text;
        }
    },

    "/History": {
        meaning: "Tells the History of PlatOS",
        run: () => ""
    },

    "/Techstack": {
        meaning: "What techstack we use and why?",
        run: () => ""
    },

    "/FCFS": {
        meaning: "Definition of FCFS",
        run: () => ""
    },

    "/SJF": {
        meaning: "Definition of SJF",
        run: () => ""
    },

    "/PRIORITY": {
        meaning: "Definition of PRIORITY",
        run: () => ""
    },

    "/ROUND_ROBIN": {
        meaning: "Definition of ROUND ROBIN",
        run: () => ""
    },

    "/Non-preemptive": {
        meaning: "Definiton of Non-Preemptive",
        run: () => ""
    },

    "/Preemptive": {
        meaning: "Definiton of Preemptive",
        run: () => ""
    },

    "/arrival_time": {
        meaning: "Definiton of Arrival Time",
        run: () => ""
    },

    "/burst_time": {
        meaning: "Definition of Burst Time",
        run: () => ""
    },

    "/completion_time": {
        meaning: "Definition of Completion Time",
        run: () => ""
    },

    "/turnaround_time": {
        meaning: "Definition of Turnaround Time",
        run: () => ""
    },

    "/waiting_time": {
        meaning: "Definition of Waiting Time",
        run: () => ""
    },
};

const platemate_welcome_text = "Welcome to PlateMate your terminal buddy!";


document.querySelector('.js-button-platemate-view')
  .addEventListener('click', () => {
    platemateSetup();
  });

// ========== PLATEMATE SETUP ==========
function platemateSetup() {
    const term_log = document.querySelector('#term-log');
    const term_form = document.querySelector('#term-form');
    const term_input = document.querySelector('#term-input');

    if (!term_log || !term_form || !term_input) {
        return; // the PlateMate view is not on the screen
    }

    // the welcome <p> sits above the log, so /clear does not remove it
    const welcome_p = document.createElement('p');
    welcome_p.style.minHeight = "1.6em"; // so the page does not jump while typing
    term_log.parentNode.insertBefore(welcome_p, term_log);
    startWelcomeTyping(welcome_p);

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

// ========== WELCOME TEXT: TYPES LETTER BY LETTER (ONLY ONCE) ==========
function startWelcomeTyping(welcome_p) {
    let letters_shown = 0;

    function typeNextLetter() {
        // stop if the user left the PlateMate view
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

// ========== RUN A COMMAND ==========
function runCommand(typed_text) {
    // show what the user typed
    printLine(`User> ${typed_text}`);

    const command = typed_text.toLowerCase();

    if (platemate_commands[command]) {
        const output = platemate_commands[command]["run"]();

        if (output) {
            printLine(output);
        }
    } else {
        printLine(`PlateMate: Unknown command: ${typed_text}. Type /help to see all commands.`);
    }
}

// ========== PRINT ONE LINE IN THE TERMINAL ==========
function printLine(text) {
    const term_log = document.querySelector('#term-log');
    const line = document.createElement('div');

    line.textContent = text; // textContent is safe, typed "<" can't break the page
    term_log.appendChild(line);

    // keep the newest line in view
    term_log.scrollTop = term_log.scrollHeight;
}