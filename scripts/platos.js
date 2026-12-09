// ===== MAIN MENU JS-LOGIC =====
const saved_sim = JSON.parse(localStorage.getItem('platos_simulation')) || {};

let process_data = JSON.parse(localStorage.getItem('platos_processes')) || [];
let simulation_result = saved_sim.result || null;
let simulation_algorithm = saved_sim.algorithm || "";
let gantt_shown = saved_sim.shown || 0;
let timer = null;
let simulation_quantum = saved_sim.quantum || 2;

// SAVE PROCESSES IN LOCALSTORAGE
function saveProcesses() {
    localStorage.setItem('platos_processes', JSON.stringify(process_data));
};

function saveSimulation() {
    localStorage.setItem('platos_simulation', JSON.stringify({
        result: simulation_result,
        algorithm: simulation_algorithm,
        shown: gantt_shown,
        quantum: simulation_quantum
    }));
}

// RENDER IN FIRST LOAD
operatingSystemRenderer();

function showView(view_name) {
    localStorage.setItem('platos_view', view_name);

    if (view_name === "story") {
        storyViewRenderer();
    } else if (view_name === "platemate") {
        platemateViewRenderer();
    } else {
        operatingSystemRenderer();
    }
}

function restoreView() {
    const saved_view = localStorage.getItem('platos_view');

    if (saved_view === "story" || saved_view === "platemate") {
        showView(saved_view);
    }
}

if (document.readyState === "loading") {
    document.addEventListener('DOMContentLoaded', restoreView);
} else {
    restoreView();
}

document.querySelector('.js-button-os-view')
  .addEventListener('click', () => {
    showView("os");
  });

document.querySelector('.js-button-terminal-view')
  .addEventListener('click', () => {
    showView("story");
  });

document.querySelector('.js-button-platemate-view')
  .addEventListener('click', () => {
    showView("platemate");
  });

// THIS IS FOR KEYBOARD SHORTCUTS
document.body.addEventListener('keydown', (event) => {
    // FOR OS VIEW 
    if (event.altKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        showView("os");

    // FOR STORY VIEW
    } else if (event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        showView("story");

    // FOR PLATEMATE
    } else if (event.altKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        showView("platemate");

    // SOUND ON
    } else if (event.altKey && event.key.toLowerCase() === 'q') {
        event.preventDefault();
        toggleSound();

    // LIGHT / DARK MODE
    } else if (event.altKey && event.key.toLowerCase() === 'w') {
        event.preventDefault();
        toggleTheme();
    }
});

// DARK MODE
const theme_button = document.querySelector('.theme-btn');

function applyTheme(is_dark) {
    document.body.classList.toggle('dark-mode', is_dark);
    theme_button.textContent = is_dark ? 'Light Mode' : 'Dark Mode';
}

// DARK MODE'S LOCALSTORAGE
applyTheme(localStorage.getItem('platos_theme') === 'dark');

function toggleTheme() {
    const is_dark = !document.body.classList.contains('dark-mode');

    applyTheme(is_dark);
    localStorage.setItem('platos_theme', is_dark ? 'dark' : 'light');
}

theme_button.addEventListener('click', () => {
    toggleTheme();
});

// OS VIEW RENDERER (GENERATED HTML INSIDE JAVASCRIPT)
function operatingSystemRenderer() {
    document.querySelector('.js-content-renderer').innerHTML = `
        <div class="card">
            <h3>Dishwashing Controls</h3>
            <div class="row">
                <div class="field">
                    <label for="algorithm">Algorithm</label>
                    <select id="algorithm">
                        <option>First Come First Serve (FCFS)</option>
                        <option>Shortest Job First (SJF)</option>
                        <option>Round Robin (RR)</option>
                        <option>Priority (PR)</option>
                    </select>
                </div>
                <div class="field" id="quantum-field" hidden>
                    <label for="quantum">RR quantum</label>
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
                    <button title="Start washing until finish" id="start">Start</button>
                    <button title="Pause washing" id="pause">Pause</button>
                    <button title="Wash dishes by dishes" id="step">Step</button>
                    <button title="Reset washing" id="reset">Reset</button>
                    <div id="non-preemptive">Non-preemptive</div>
                </div>
            </div>
        </div>

        <div class="card">
            <h3>Select Mode and What to Wash</h3>
            <div class="row">
                <div class="field">
                    <label for="mode">Mode</label>
                    <select id="mode">
                        <option value="mode1">Rinse</option>
                        <option value="mode2">Express</option>
                        <option value="mode3">Glass/Delicate</option>
                        <option value="mode4">Normal</option>
                        <option value="mode5">Heavy Wash</option>
                        <option value="mode6">Eco</option>
                        <option value="mode7">Auto</option>
                        <option value="custom">Custom</option>
                    </select>
                </div>
                <div class="field">
                    <label for="name">What to wash?</label>
                    <select id="name">
                        <option value="Plates">Plates</option>
                        <option value="Mug">Mug</option>
                        <option value="Spoon">Spoon</option>
                        <option value="Fork">Fork</option>
                        <option value="Bowl">Bowl</option>
                        <option value="FryingPan">Frying Pan</option>
                        <option value="Container">Container</option>
                        <option value="Spatula">Spatula</option>
                        <option value="CuttingBoard">Cutting Board</option>
                    </select>
                </div>
                <div class="field">
                    <label for="arrival">Arrival (0 = starting value)</label>
                    <input id="arrival" type="number" min="0" step="1" value="0">
                </div>
                <div class="field">
                    <label for="burst">CPU burst (mode default)</label>
                    <input id="burst" type="number" min="1" step="1" value="2" readonly>
                </div>
                <div class="field">
                    <label for="priority">Priority (1 = highest)</label>
                    <input id="priority" type="number" min="1" step="1" value="2">
                </div>
                <button title="Add dishes" id="add">Add process</button>
                <button title="Remove dishes" id="remove">Remove process</button>
            </div>
        </div><div class="card card-table"><h3>Dishwasher</h3><div class="table-wrap"><table><thead><tr><th>PID</th><th>Process</th><th>Arrival</th><th>Burst</th>
                            <th>Completion Time</th><th>Turnaround Time</th><th>Waiting Time</th>
                            <th>Remaining</th><th>Priority</th><th>State</th>
                        </tr>
                    </thead>
                    <tbody id="process-body"></tbody>
                </table>
            </div>
        </div>

        <div class="card">
            <h3>Live Gantt Chart</h3>
            <div id="gantt-chart" style="display:flex; gap:4px; overflow-x:auto;"></div>
            <p id="gantt-summary"></p>
        </div>
    `;

    operatingSystemSetup();
};

// OS VIEW BUTTONS AND EVENT LISTENERS
function operatingSystemSetup() {

    const speedSelect = document.querySelector('#speed');
    speedSelect.value = localStorage.getItem('platos_speed') || "700";
    speedSelect.addEventListener('change', () => {
        localStorage.setItem('platos_speed', speedSelect.value);
    });

    // LOAD THE SAVED ALGORITHM (first time: the first one in the list)
    const algorithmSelect = document.querySelector('#algorithm');
    algorithmSelect.value = localStorage.getItem('platos_algorithm') || algorithmSelect.value;

    // THE BOX SAYS "Preemptive" ONLY FOR ROUND ROBIN
    const typeBox = document.querySelector('#non-preemptive');
    const showType = () => typeBox.textContent = algorithmSelect.value === "Round Robin (RR)" ? "Preemptive Scheduling" : "Non-preemptive Scheduling";
    showType();

    // LOAD THE SAVED QUANTUM (first time: 2)
    document.querySelector('#quantum').value = localStorage.getItem('platos_quantum') || simulation_quantum;

    if (algorithmSelect.value === "Round Robin (RR)") {
        document.querySelector('#quantum-field').hidden = false;
    }

    document.querySelector('#algorithm')
      .addEventListener('change', () => {
        localStorage.setItem('platos_algorithm', algorithmSelect.value);
        showType();
        document.querySelector('#quantum-field').hidden =
            document.querySelector('#algorithm').value !== "Round Robin (RR)";
        resetSimulation();
    });

    // CHANGING QUANTUM RESETS RR
    document.querySelector('#quantum')
      .addEventListener('change', () => {
        simulation_quantum = document.querySelector('#quantum').value;
        localStorage.setItem('platos_quantum', simulation_quantum);
        resetSimulation();
      });
    // ADD PROCESS
    document.querySelector('#add')
      .addEventListener('click', () => {
        addProcess();
      });

    // REMOVE PROCESS
    document.querySelector('#remove')
      .addEventListener('click', () => {
        removeProcess();
      });

    // START BUTTON
    document.querySelector('#start')
      .addEventListener('click', () => {
        startSimulation();
      });

    // PAUSE BUTTON
    document.querySelector('#pause')
      .addEventListener('click', () => {
        if (process_data.length === 0) {
            showPopup("Add at least one process first.");
            return;
        }
        
        pauseSimulation();
      });

    // STEP BUTTON
    document.querySelector('#step')
      .addEventListener('click', () => {
        stepSimulation();
      });

    // RESET BUTTON
    document.querySelector('#reset')
      .addEventListener('click', () => {
        if (process_data.length === 0) {
            showPopup("The table is empty.");
            return;
        }
        
        resetSimulation();
      })

    drawProcessTable();
    drawGantt();
    
    const modeBurstDefaults = {
        mode1: 13,
        mode2: 30,
        mode3: 80,
        mode4: 100,
        mode5: 125,
        mode6: 130,
        mode7: 205
    };

    const dishPriorities = {
        Plates: 3, Mug: 1, Spoon: 2, Fork: 2, Bowl: 4,
        Container: 6, FryingPan: 8, Spatula: 5, CuttingBoard: 7
    };

    const modeSelect = document.querySelector('#mode');
    const dishSelect = document.querySelector('#name');
    const burstInput = document.querySelector('#burst');
    const priorityInput = document.querySelector('#priority');
    const burstLabel = document.querySelector('label[for="burst"]');

    const updateBurst = () => {
        if (modeSelect.value === 'custom') {
            burstInput.readOnly = false;
            burstLabel.textContent = 'CPU burst (custom)';
            return;
        }
        burstInput.value = modeBurstDefaults[modeSelect.value];
        burstInput.readOnly = true;
        burstLabel.textContent = 'CPU burst (mode default)';
    };

    const updatePriority = () => {
        priorityInput.value = dishPriorities[dishSelect.value];
    };

    // LOAD THE SAVED MODE AND DISH (first time: Rinse and Plates)
    modeSelect.value = localStorage.getItem('platos_mode') || "mode1";
    dishSelect.value = localStorage.getItem('platos_dish') || "Plates";

    // SAVE THEM WHEN THE USER CHANGES THEM
    modeSelect.addEventListener('change', () => {
        localStorage.setItem('platos_mode', modeSelect.value);
        updateBurst();
    });

    dishSelect.addEventListener('change', () => {
        localStorage.setItem('platos_dish', dishSelect.value);
        updatePriority();
    });

    updateBurst();
    updatePriority();

}
// ADD PROCESS FUNCTION
function addProcess() {
    const name = document.querySelector('#name').value;
    const arrival_time = document.querySelector('#arrival').value;
    const burst_time = document.querySelector('#burst').value;
    const priority = document.querySelector('#priority').value;

    const process_id = `P${process_data.length + 1}`;
    const new_process = fcfs_create_process(process_id, arrival_time, burst_time);

    // Extra information used by the website.
    new_process['name'] = name.replace(/</g, '&lt;');
    new_process['priority'] = parseInt(priority, 10);

    if (isNaN(new_process['arrival_time']) || isNaN(new_process['burst_time'])) {
        showPopup('Please enter a number for Arrival and CPU burst.');
        return;
    }

    if (new_process['arrival_time'] < 0 || new_process['burst_time'] < 1) {
        showPopup('Arrival must be 0 or more, and CPU burst must be at least 1.');
        return;
    }

    if (isNaN(new_process['priority']) || new_process['priority'] < 1) {
        showPopup('Priority should be at least 1.');
        return;
    }

    resetSimulation();
    process_data.push(new_process);
    saveProcesses();
    drawProcessTable();
}

// REMOVE PROCESS FUNCTION
function removeProcess() {
    if (process_data.length === 0) {
        showPopup("There are no processes to remove.");
        return;
    }

    const removed_process = process_data.pop();
    saveProcesses();

    resetSimulation();

    console.log(`${removed_process["process"]} was removed.`);
}

// RUN ALGORITHM FUNCTION
function runAlgorithm() {
    // already calculated (for example after Pause), so keep it
    if (simulation_result !== null) {
        return true;
    }

    if (process_data.length === 0) {
        showPopup("Add at least one process first.");
        return false;
    }

    const algorithmSelect = document.querySelector('#algorithm');
    const algorithm = algorithmSelect ? algorithmSelect.value : story_pref_algorithm;
    // IF user choose FCFS
    if (algorithm === "First Come First Serve (FCFS)") {
        simulation_result = fcfs_scheduling(process_data);

    // IF user choose SJF
    } else if (algorithm === "Shortest Job First (SJF)") {
        simulation_result = sjf_scheduling(process_data);

    // IF user choose PRIORITY
    } else if (algorithm === "Priority (PR)") {
        simulation_result = priority_scheduling(process_data);

    // IF user choose ROUND ROBIN
    } else if (algorithm === "Round Robin (RR)") {
        try {
            const quantumSelect = document.querySelector('#quantum');
            simulation_quantum = quantumSelect ? quantumSelect.value : simulation_quantum;
            simulation_result = rr_scheduling(process_data, simulation_quantum);
        } catch (error) {
            showPopup(error.message); return false;
        }

    } else {
        showPopup(`${algorithm} is not available yet.`);
        return false;
    }

    simulation_algorithm = algorithm;
    gantt_shown = 0;
    saveSimulation();
    return true;
}

// START / PAUSE / STEP / RESET 
function startSimulation() {

    // if the last run already finished, start over from the beginning
    if (simulation_result !== null && gantt_shown >= simulation_result["gantt_chart"].length) {
        resetSimulation();
    }

    if (!runAlgorithm()) {
        return;
    }

    pauseSimulation(); // makes sure only one timer is running

    const speedSelect = document.querySelector('#speed');
    const speed = speedSelect ? Number(speedSelect.value) : 700;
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

// RESET SIMULATION FUNCTION
function resetSimulation() {
    pauseSimulation();
    simulation_result = null;
    simulation_algorithm = "";
    gantt_shown = 0;
    saveSimulation();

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

    saveSimulation();
    drawProcessTable();
    drawGantt();

    // stop the timer after the last block
    if (gantt_shown >= simulation_result["gantt_chart"].length) {
        pauseSimulation();
    }
}

// ========== NEW: DRAW THE PROCESS TABLE ==========
function drawProcessTable() {
    if (typeof drawStory === 'function') drawStory();

    const process_body = document.querySelector('#process-body');

    if (!process_body) {
        return; // OS View is not on the screen right now
    }

    const time_run = {};
    const last_end = {};
    if (simulation_result !== null) {
        for (const item of simulation_result["gantt_chart"].slice(0, gantt_shown)) {
            time_run[item["process"]] = (time_run[item["process"]] || 0) + (item["end"] - item["start"]);
            last_end[item["process"]] = item["end"];
        }
    }

    let rows = "";

    for (const process of process_data) {
        const remaining_time = process["burst_time"] - (time_run[process["process"]] || 0);
        const is_done = remaining_time === 0;

        let completion_time = "-";
        let turnaround_time = "-";
        let waiting_time = "-";

        if (is_done) {
            completion_time = last_end[process["process"]];
            turnaround_time = completion_time - process["arrival_time"];
            waiting_time = turnaround_time - process["burst_time"];
        }

        rows += `
            <tr>
                <td>${process["process"]}</td>
                <td>${process["name"]}</td>
                <td>${process["arrival_time"]}</td>
                <td>${process["burst_time"]}</td>
                <td>${completion_time}</td>
                <td>${turnaround_time}</td>
                <td>${waiting_time}</td>
                <td>${remaining_time}</td>
                <td>${process["priority"]}</td>
                <td>${is_done ? "Done" : "Ready"}</td>
            </tr>
        `;
    }

    if (process_data.length === 0) {
        rows = `<tr><td colspan="7">No processes yet. Add one in the Add Process card.</td></tr>`;
    }

    process_body.innerHTML = rows;
}

// GANTT CHART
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

// ERROR POP UP FUNCTION
function showPopup(message) {
    document.querySelector('.popup-message').textContent = message;
    document.querySelector('.popup').classList.add('show');

    playSound(errorSound);
}

document.querySelector('.popup-close')
  .addEventListener('click', () => {
    document.querySelector('.popup').classList.remove('show');
  });


// Settings Pop-up
const settings_popup = document.querySelector('.settings-popup');

// OPEN
document.querySelector('.settings-btn')
  .addEventListener('click', () => {
    settings_popup.classList.add('show');
  });

// CLOSE
document.querySelector('.settings-close')
  .addEventListener('click', () => {
    settings_popup.classList.remove('show');
  });

settings_popup.addEventListener('click', (event) => {
    if (event.target === settings_popup) {
        settings_popup.classList.remove('show');
    }
});