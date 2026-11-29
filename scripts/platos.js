// ===== MAIN MENU JS-LOGIC =====

// ===== NEW: SIMULATION STATE =====
// These live OUTSIDE the renderers, because every tab switch rebuilds the screen with innerHTML.
// They must be declared ABOVE the first-load call below.
let process_data = [];            // all processes added by the user (same name as the Python files)
let simulation_result = null;     // what fcfs_scheduling() / sjf_scheduling() returned
let simulation_algorithm = "";    // "FCFS" or "SJF" (the algorithm used for simulation_result)
let gantt_shown = 0;              // how many Gantt blocks are visible so far
let timer = null;                 // the setInterval used by Start
let simulation_quantum = 2;       // NEW: the quantum used by the last Round Robin run

// RENDER IN FIRST LOAD
operatingSystemRenderer();

document.querySelector('.js-button-os-view')
  .addEventListener('click', () => {
    operatingSystemRenderer();
  });

document.querySelector('.js-button-terminal-view')
  .addEventListener('click', () => {
    terminalViewRenderer();
  });

document.querySelector('.js-button-platemate-view')
  .addEventListener('click', () => {
    platemateViewRenderer();
  });

// ========== OS VIEW RENDERER ==========
function operatingSystemRenderer() {
    // NEW: the 3 view buttons now live in the sidebar (platos_1.html), so the header is not rendered anymore
    /*
    document.querySelector('.js-header').innerHTML = `
        <button class="js-button-os-view button-os-view">
            OS View
        </button>

        <button class="js-button-terminal-view button-terminal-view">
            Terminal 
        </button>

        <button class="js-button-platemate-view">
            PlateMate
        </button>
    `;
    */

    document.querySelector('.js-content-renderer').innerHTML = `
        <div class="card">
            <h3>Simulation Controls</h3>
            <div class="row">
                <div class="field">
                    <label for="algorithm">Algorithm</label>
                    <select id="algorithm">
                        <option>FCFS</option>
                        <option>SJF</option>
                        <option>Round Robin</option>
                        <option>Priority</option>
                    </select>
                </div>
                <div class="field" id="quantum-field" hidden>
                    <label for="quantum">RR quantum</label>
                    <!-- <input id="quantum" type="number" min="1" step="2" value="2"> -->
                    <!-- NEW: step="1" so the arrows go 1, 2, 3... (step="2" only allowed 1, 3, 5...) -->
                    <input id="quantum" type="number" min="1" step="1" value="2">
                </div>
                <div class="field">
                    <label for="speed">Speed</label>
                    <select id="speed">
                        <option value="1300">Slow (1300ms)</option>
                        <option value="700">Normal (700ms)</option>
                        <option value="250">Fast (250ms)</option>
                    </select>
                </div>
                <div class="buttons">
                    <button id="start">Start</button>
                    <button id="pause">Pause</button>
                    <button id="step">Step</button>
                    <button id="reset">Reset</button>
                </div>
            </div>
        </div>



        <div class="card">
            <h3>Add Process</h3>
            <div class="row">
                <div class="field">
                    <label for="name">Name</label>
                    <input id="name" type="text" value="Plates">
                </div>
                <div class="field">
                    <label for="arrival">Arrival</label>
                    <input id="arrival" type="number" min="0" step="1" value="0">
                </div>
                <div class="field">
                    <label for="burst">CPU burst</label>
                    <input id="burst" type="number" min="0" step="1" value="2">
                </div>
                <div class="field">
                    <label for="priority">Priority (1 = highest)</label>
                    <input id="priority" type="number" min="1" step="1" value="2">
                </div>
                <button id="add">Add process</button>
            </div>
        </div>



        <!-- <div class="card card-big"> -->
        <!-- NEW: card-table grows with the table instead of scrolling inside the card -->
        <div class="card card-table">
            <h3>Process Table</h3>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>PID</th><th>Process</th><th>Arrival</th><th>Burst</th>
                            <th>Remaining</th><th>Priority</th><th>State</th>
                        </tr>
                    </thead>
                    <tbody id="process-body"></tbody>
                </table>
            </div>
        </div>

        <div class="card">
            <h3>Live Gantt Chart</h3>
            <!-- NEW: the Gantt blocks go here -->
            <div id="gantt-chart" style="display:flex; gap:4px; overflow-x:auto;"></div>
            <!-- NEW: averages and CPU utilization show here when the simulation finishes -->
            <p id="gantt-summary"></p>
        </div>
    `;

    // NEW: the sidebar buttons are never rebuilt now, so they only need the listeners at the top of the file.
    // (adding them here again would stack a new click listener on every render)
    /*
    // ===== OS LISTENER =====
    document.querySelector('.js-button-os-view')
      .addEventListener('click', () => {
        operatingSystemRenderer();
    });

    // ===== TERMINAL LISTENER =====
    document.querySelector('.js-button-terminal-view')
      .addEventListener('click', () => {
        terminalViewRenderer();
    });

    // ===== PLATEMATE LISTENER =====
    document.querySelector('.js-button-platemate-view')
      .addEventListener('click', () => {
        platemateViewRenderer();
    });
    */

    // NEW: connect the buttons of the OS View (must run AFTER the HTML above exists)
    operatingSystemSetup();
};

// ========== NEW: OS VIEW SETUP (buttons and listeners) ==========
function operatingSystemSetup() {

    // keep the dropdown on the algorithm that was used (the screen is rebuilt on every tab switch)
    if (simulation_algorithm !== "") {
        document.querySelector('#algorithm').value = simulation_algorithm;
    }

    // NEW: Round Robin also needs its quantum box shown again, with the quantum that was used
    if (simulation_algorithm === "Round Robin") {
        document.querySelector('#quantum-field').hidden = false;
        document.querySelector('#quantum').value = simulation_quantum;
    }

    // changing the algorithm clears the old result
    document.querySelector('#algorithm')
      .addEventListener('change', () => {
        // the quantum box is only needed by Round Robin
        document.querySelector('#quantum-field').hidden =
            document.querySelector('#algorithm').value !== "Round Robin";
        resetSimulation();
    });

    // NEW: changing the quantum also makes the old Round Robin result outdated
    document.querySelector('#quantum')
      .addEventListener('change', resetSimulation);

    document.querySelector('#add').addEventListener('click', addProcess);
    document.querySelector('#start').addEventListener('click', startSimulation);
    document.querySelector('#pause').addEventListener('click', pauseSimulation);
    document.querySelector('#step').addEventListener('click', stepSimulation);
    document.querySelector('#reset').addEventListener('click', resetSimulation);

    // show what is already stored (in case we came back from another tab)
    drawProcessTable();
    drawGantt();
}

// ========== NEW: ADD PROCESS ==========
function addProcess() {
    const name = document.querySelector('#name').value;
    const arrival_time = document.querySelector('#arrival').value;
    const burst_time = document.querySelector('#burst').value;
    const priority = document.querySelector('#priority').value;

    // PID is P1, P2, P3... just like the Python files
    const process_id = `P${process_data.length + 1}`;

    // same dictionary as the Python (fcfs_create_process and sjf_create_process are identical)
    const new_process = fcfs_create_process(process_id, arrival_time, burst_time);

    // extra info that only the website needs
    new_process["name"] = name.replace(/</g, "&lt;"); // replace "<" so it can't break the table
    new_process["priority"] = parseInt(priority, 10);

    if (isNaN(new_process["arrival_time"]) || isNaN(new_process["burst_time"])) {
        alert("Please enter a number for Arrival and CPU burst.");
        return;
    }

    if (new_process["arrival_time"] < 0 || new_process["burst_time"] < 1) {
        alert("Arrival must be 0 or more, and CPU burst must be at least 1.");
        return;
    }

    // a new process means the old result is outdated
    resetSimulation();

    process_data.push(new_process);
    drawProcessTable();
}

// ========== NEW: RUN THE ALGORITHM ==========
// Calls the function from fcfs5.js or SJF1.js. Returns false if it can't run.
function runAlgorithm() {

    // already calculated (for example after Pause), so keep it
    if (simulation_result !== null) {
        return true;
    }

    if (process_data.length === 0) {
        alert("Add at least one process first.");
        return false;
    }

    const algorithm = document.querySelector('#algorithm').value;

    if (algorithm === "FCFS") {
        simulation_result = fcfs_scheduling(process_data);
    } else if (algorithm === "SJF") {
        simulation_result = sjf_scheduling(process_data);
    } else if (algorithm === "Priority") {
        simulation_result = priority_scheduling(process_data);
    } else if (algorithm === "Round Robin") {
        // NEW: rr_scheduling(processes, quantum) from rr.js
        // It throws an Error for a bad quantum or process, so we catch it and show the message
        try {
            simulation_quantum = document.querySelector('#quantum').value;
            simulation_result = rr_scheduling(process_data, simulation_quantum);
        } catch (error) {
            alert(error.message);
            return false;
        }
    } else {
        alert(`${algorithm} is not available yet.`);
        return false;
    }

    simulation_algorithm = algorithm;
    gantt_shown = 0;
    return true;
}

// ========== NEW: START / PAUSE / STEP / RESET ==========
function startSimulation() {

    // if the last run already finished, start over from the beginning
    if (simulation_result !== null && gantt_shown >= simulation_result["gantt_chart"].length) {
        resetSimulation();
    }

    if (!runAlgorithm()) {
        return;
    }

    pauseSimulation(); // makes sure only one timer is running

    const speed = Number(document.querySelector('#speed').value);
    timer = setInterval(showNextBlock, speed);
}

function pauseSimulation() {
    clearInterval(timer);
    timer = null;
}

function stepSimulation() {
    if (!runAlgorithm()) {
        return;
    }

    pauseSimulation();
    showNextBlock();
}

function resetSimulation() {
    pauseSimulation();
    simulation_result = null;
    simulation_algorithm = "";
    gantt_shown = 0;

    drawProcessTable();
    drawGantt();
}

// shows one more Gantt block (used by both Start and Step)
function showNextBlock() {
    if (simulation_result === null) {
        return;
    }

    if (gantt_shown < simulation_result["gantt_chart"].length) {
        gantt_shown++;
    }

    drawProcessTable();
    drawGantt();

    // stop the timer after the last block
    if (gantt_shown >= simulation_result["gantt_chart"].length) {
        pauseSimulation();
    }
}

// ========== NEW: DRAW THE PROCESS TABLE ==========
function drawProcessTable() {
    const process_body = document.querySelector('#process-body');

    if (!process_body) {
        return; // OS View is not on the screen right now
    }

    // OLD (marked a process Done as soon as ONE of its blocks was shown):
    // let finished_ids = [];
    // if (simulation_result !== null) {
    //     finished_ids = simulation_result["gantt_chart"]
    //         .slice(0, gantt_shown)
    //         .map(item => item["process"]);
    // }

    // NEW: Round Robin runs a process in several slices, so we add up the time each process
    // has already run in the Gantt blocks that are shown. Remaining = burst - time run.
    // (FCFS, SJF and Priority give the same table as before, because each process has one block)
    const time_run = {};
    if (simulation_result !== null) {
        for (const item of simulation_result["gantt_chart"].slice(0, gantt_shown)) {
            time_run[item["process"]] = (time_run[item["process"]] || 0) + (item["end"] - item["start"]);
        }
    }

    let rows = "";

    for (const process of process_data) {
        const remaining_time = process["burst_time"] - (time_run[process["process"]] || 0);
        const is_done = remaining_time === 0;

        rows += `
            <tr>
                <td>${process["process"]}</td>
                <td>${process["name"]}</td>
                <td>${process["arrival_time"]}</td>
                <td>${process["burst_time"]}</td>
                <td>${remaining_time}</td>
                <td>${process["priority"]}</td>
                <td>${is_done ? "Done" : "Ready"}</td>
            </tr>
        `;
    }

    // NEW: friendly message while the table is empty
    if (process_data.length === 0) {
        rows = `<tr><td colspan="7">No processes yet. Add one in the Add Process card.</td></tr>`;
    }

    process_body.innerHTML = rows;
}

// ========== NEW: DRAW THE GANTT CHART ==========
function drawGantt() {
    const gantt_box = document.querySelector('#gantt-chart');
    const gantt_summary = document.querySelector('#gantt-summary');

    if (!gantt_box) {
        return; // OS View is not on the screen right now
    }

    if (simulation_result === null) {
        gantt_box.innerHTML = "";
        gantt_summary.innerHTML = "Press Start or Step to run the simulation.";
        return;
    }

    let blocks = "";

    for (const item of simulation_result["gantt_chart"].slice(0, gantt_shown)) {
        const is_idle = item["process"] === "IDLE";

        blocks += `
            <div style="flex:${item["end"] - item["start"]}; min-width:70px; padding:8px;
                        text-align:center; border-radius:8px;
                        border:1px solid rgba(255,255,255,0.4);
                        background:${is_idle ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.25)"};">
                <strong>${item["process"]}</strong><br>
                <small>${item["start"]} - ${item["end"]}</small>
            </div>
        `;
    }

    gantt_box.innerHTML = blocks;

    // show the averages only when every block is shown
    if (gantt_shown >= simulation_result["gantt_chart"].length) {
        gantt_summary.innerHTML =
            `${simulation_algorithm} | ` +
            `Average Turnaround Time: ${simulation_result["average_turnaround"].toFixed(2)}ms | ` +
            `Average Waiting Time: ${simulation_result["average_waiting"].toFixed(2)}ms | ` +
            `CPU Utilization: ${simulation_result["cpu_utilization"].toFixed(2)}%`;
    } else {
        gantt_summary.innerHTML = "Running...";
    }
}

// ========== TERMINAL RENDERER ==========
function terminalViewRenderer() {
    // NEW: the 3 view buttons now live in the sidebar (platos_1.html), so the header is not rendered anymore
    /*
    document.querySelector('.js-header').innerHTML = `
        <button class="js-button-os-view button-os-view">
            OS View
        </button>

        <button class="js-button-terminal-view button-terminal-view">
            Terminal 
        </button>

        <button class="js-button-platemate-view">
            PlateMate
        </button>
    `;
    */

    // NEW: the Terminal view prints the same text the Python files printed
    let terminal_text = "Run a simulation in the OS View first.";

    if (simulation_result !== null) {
        if (simulation_algorithm === "FCFS") {
            terminal_text = fcfs_get_output(simulation_result);
        } else if (simulation_algorithm === "Priority") {
            terminal_text = priority_get_output(simulation_result);
        } else if (simulation_algorithm === "Round Robin") {
            // NEW: rr_get_output(result) from rr.js
            terminal_text = rr_get_output(simulation_result);
        } else {
            terminal_text = sjf_get_output(simulation_result);
        }
    }

    document.querySelector('.js-content-renderer').innerHTML = `
        <div class="card card-big">
            <!-- <h3>NONE</h3> -->
            <h3>Terminal Output</h3>
            <pre style="font-family:monospace; overflow-x:auto;">${terminal_text}</pre>
        </div>  
    `;

    // NEW: the sidebar buttons are never rebuilt now, so they only need the listeners at the top of the file.
    // (adding them here again would stack a new click listener on every render)
    /*
    // === OS LISTENER ===
    document.querySelector('.js-button-os-view')
      .addEventListener('click', () => {
        operatingSystemRenderer();
    });

    // === TERMINAL LISTENER ===
    document.querySelector('.js-button-terminal-view')
      .addEventListener('click', () => {
        terminalViewRenderer();
    });

    // === PLATEMATE LISTENER ===
    document.querySelector('.js-button-platemate-view')
      .addEventListener('click', () => {
        platemateViewRenderer();
    });
    */
}

// ========== PLATEMATE RENDERER ==========
function platemateViewRenderer() {
    // NEW: the 3 view buttons now live in the sidebar (platos_1.html), so the header is not rendered anymore
    /*
    document.querySelector('.js-header').innerHTML = `
        <button class="js-button-os-view button-os-view">
            OS View
        </button>

        <button class="js-button-terminal-view button-terminal-view">
            Terminal 
        </button>

        <button class="js-button-platemate-view">
            PlateMate
        </button>
    `;
    */

    document.querySelector('.js-content-renderer').innerHTML = `
        <div class="card card-big">
            <div class="terminal">
                <div class="term-log" id="term-log" role="log" aria-live="polite"></div>
                <form class="term-line" id="term-form">
                    <label class="term-prompt" for="term-input">plat&gt;</label>
                    <input id="term-input" type="text" autocomplete="off" spellcheck="false" autocapitalize="off">
                </form>      
            </div>
        </div>  
    `;

    // NEW: the sidebar buttons are never rebuilt now, so they only need the listeners at the top of the file.
    // (adding them here again would stack a new click listener on every render)
    /*
    // === OS LISTENER ===
    document.querySelector('.js-button-os-view')
      .addEventListener('click', () => {
        operatingSystemRenderer();
    });

    // === TERMINAL LISTENER ===
    document.querySelector('.js-button-terminal-view')
      .addEventListener('click', () => {
        terminalViewRenderer();
    });

    // === PLATEMATE LISTENER ===
    document.querySelector('.js-button-platemate-view')
      .addEventListener('click', () => {
        platemateViewRenderer();
    });
    */
}