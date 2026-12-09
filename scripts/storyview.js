// STORYVIEW JAVASCRIPT LOGIC

// WHEN CLICKED, IT WILL RENDER STORYVIEW
document.querySelector('.js-button-terminal-view')
  .addEventListener('click', () => {
    storyViewRenderer();
  });

function storyViewRenderer() {
    document.querySelector('.js-content-renderer').innerHTML = `
        <div class="main-container" id="story-root">
            <div class="card">
                <div class="story-view-header">
                    <div class="story-view-header-text">
                        <h2>Story View ${story_scenario.title}</h2>
                        <p>${story_scenario.subtitle}</p>
                    </div>
                    <span class="sv-badge" id="story-badge"></span>
                </div>
            </div>

            <div class="sv-grid">
                <div class="card sv-queue-card">
                    <h3> Waiting Queue <small>(Ready queue)</small></h3>
                    <div class="sv-zone" id="story-queue"></div>
                </div>
                <div class="card sv-station-card">
                    <h3> Washing Station <small>(CPU)</small></h3>
                    <div id="story-station"></div>
                </div>
                <div class="card sv-done-card">
                    <h3> Completed Batches <small>(Terminated)</small></h3>
                    <div class="sv-zone" id="story-done"></div>
                </div>
            </div>

            <div class="card sv-why" id="story-why"></div>

            <div class="card">
                <h3> Dishwashing Timeline click a block for "Why?"</h3>
                <div class="sv-timeline" id="story-timeline"></div>
            </div>

            <div class="card">
                <h3> Time Machine <small>(rewind and replay any time unit)</small></h3>
                <div class="sv-tm-row">
                    <button id="story-tm-start" title="Go to time 0">⏮ Start</button>
                    <button id="story-tm-back" title="Go back 1 time unit">◀ −1</button>
                    <button id="story-tm-play" title="Replay from here">▶ Replay</button>
                    <button id="story-tm-next" title="Go forward 1 time unit">+1 ▶</button>
                    <button id="story-tm-live" title="Back to the live simulation">⏭ Live</button>
                </div>
                <div class="sv-tm-row" style="margin-top:10px;">
                    <input type="range" id="story-tm-slider" min="0" max="0" step="1" value="0" disabled>
                    <span id="story-tm-label">Live · time 0</span>
                </div>
                <div class="sv-tm-row" style="margin-top:10px;">
                    <label for="story-tm-speed">Speed:</label>
                    <select id="story-tm-speed">
                        <option value="1200">Slow</option>
                        <option value="700" selected>Normal</option>
                        <option value="300">Fast</option>
                    </select>
                </div>
            </div>

            <div class="card sv-info-card">
                <h4> What's Happening</h4>
                <p id="story-happening"></p>
            </div>
            <div class="card sv-info-card">
                <h4> Key Takeaway</h4>
                <p id="story-takeaway"></p>
            </div>
        </div>
    `;
    storySetup();
}

// STORY SCENARIO (THE TEXTS USED TO TELL THE STORY)
const story_scenario = {
    title: "Dishwashing Scenario",
    subtitle: "Same scheduling result, just a simpler story!",
    algorithm_names: {
        "FCFS": "First Come, First Served (FCFS)",
        "SJF": "Shortest Job First (SJF)",
        "Round Robin": "Round Robin",
        "Priority": "Priority Scheduling"
    },
    algorithm_ideas: {
        "FCFS": "Batches are washed in the order they arrive, just like a real line.",
        "SJF": "The quickest batch goes in first, so small jobs don't get stuck behind big ones.",
        "Round Robin": "Every batch gets a short, fair turn in the dishwasher, then goes back in line.",
        "Priority": "Urgent batches (priority 1) jump ahead of the others."
    }
};

// STORY VIEW VARIABLES
let story_why_index = null;          // the timeline block explained in the "Why?" card
let story_time = null;               // the Time Machine time (null = follow the live simulation)
let story_play_timer = null;         // the Replay timer
let story_pref_algorithm = "FCFS";   // the algorithm chosen in the OS View
let story_speed = "700";

const story_storage_key = "story_view_state";

function storySave() {
    try {
        localStorage.setItem(story_storage_key, JSON.stringify({
            why: story_why_index,
            time: story_time,
            algorithm: story_pref_algorithm,
            speed: story_speed
        }));
    } catch (error) {}
}

function storyLoad() {
    try {
        const saved = JSON.parse(localStorage.getItem(story_storage_key));
        if (!saved) return;
        story_why_index = saved.why;
        story_time = saved.time;
        story_pref_algorithm = saved.algorithm || story_pref_algorithm;
        story_speed = saved.speed || story_speed;
    } catch (error) {}
}

storyLoad();

// REMEMBER THE ALGORITHM CHOSEN IN THE OS VIEW
document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'algorithm') {
        story_pref_algorithm = event.target.value;
        storySave();
    }
});

// ===== HELPERS =====
function storyUnits(n) {
    return `${n} unit${n === 1 ? "" : "s"}`;
}

// BATCH NAME WITH ITS PID, EXAMPLE: Plates (P1)
function storyLabel(p) {
    return `<strong>${p["name"]}</strong> <small>(${p["process"]})</small>`;
}

// EVERY BATCH GETS ITS OWN COLOR
function storyHue(pid) {
    const idx = process_data.findIndex(p => p["process"] === pid);
    return (Math.max(idx, 0) * 67 + 210) % 360;
}

// THE RUNNING SIMULATION'S ALGORITHM, OR THE ONE CHOSEN IN THE OS VIEW
function storyAlgorithm() {
    return simulation_algorithm !== "" ? simulation_algorithm : story_pref_algorithm;
}

// THE LAST TIME UNIT THE LIVE SIMULATION HAS REACHED SO FAR
function storyLiveEnd() {
    if (simulation_result === null || gantt_shown === 0) {
        return 0;
    }
    const chart = simulation_result["gantt_chart"];
    return chart[Math.min(gantt_shown, chart.length) - 1]["end"];
}

// THE TIME THE STORY VIEW IS SHOWING (LIVE TIME OR THE TIME MACHINE TIME)
function storyTime() {
    const live = storyLiveEnd();
    return story_time === null ? live : Math.max(0, Math.min(story_time, live));
}

// ===== SNAPSHOT =====
// Rebuilds "what is going on at time t" from the Gantt chart the scheduler already made
function storySnapshot() {
    const chart = simulation_result !== null ? simulation_result["gantt_chart"] : [];
    const blocks = chart.slice(0, gantt_shown);   // everything the simulation has produced so far
    const live = storyLiveEnd();
    const t = storyTime();                        // the moment we are looking at

    const run = {};        // units already washed per PID, up to time t
    const queued_at = {};  // when a batch last joined the queue (orders the Round Robin line)
    let last = null;       // the block the dishwasher is in at time t

    for (const b of blocks) {
        if (b["start"] >= t) break;

        const end = Math.min(b["end"], t);
        last = b;

        if (b["process"] === "IDLE") continue;

        run[b["process"]] = (run[b["process"]] || 0) + (end - b["start"]);
        queued_at[b["process"]] = end;
    }

    const washer_pid = last && last["process"] !== "IDLE" ? last["process"] : null;
    const left = p => Number(p["burst_time"]) - (run[p["process"]] || 0);
    const arrival = p => Number(p["arrival_time"]);

    // BATCHES THAT HAVE NOT REACHED THE SINK YET
    const coming = process_data.filter(p => arrival(p) > t);

    // BATCHES THAT ARE CLEAN
    const done = process_data.filter(p => arrival(p) <= t && left(p) === 0);

    // A batch in the middle of its turn is inside the dishwasher, not waiting in line
    const mid_turn = washer_pid !== null && t < last["end"] ? washer_pid : null;
    const line = process_data.filter(p => arrival(p) <= t && left(p) > 0 && p["process"] !== mid_turn);

    // ORDER THE QUEUE THE WAY THE CHOSEN ALGORITHM WOULD
    const algo = storyAlgorithm();

    if (algo === "SJF") {
        line.sort((a, b) => left(a) - left(b) || arrival(a) - arrival(b));

    } else if (algo === "Priority") {
        line.sort((a, b) => a["priority"] - b["priority"] || arrival(a) - arrival(b));

    } else if (algo === "Round Robin") {
        const key = p => (queued_at[p["process"]] !== undefined ? queued_at[p["process"]] : arrival(p));
        line.sort((a, b) => key(a) - key(b) || arrival(a) - arrival(b));

    } else {
        line.sort((a, b) => arrival(a) - arrival(b));
    }

    return { chart, blocks, live, t, run, left, last, washer_pid, coming, done, line, algo };
}

// A LITTLE STACK OF DISHES (standing = the dishes in the clean rack)
function storyStack(count, hue, standing = false) {
    const wrapper_class = standing ? "sv-rack-stack" : "sv-stack";
    const dish_class = standing ? "sv-plate-standing" : "sv-plate";
    const dishes = Math.min(Math.max(count, 1), 5);   // draw 1 to 5 dishes

    // ONE DIV PER DISH (its position is in story-view.css)
    let html = "";
    for (let k = 0; k < dishes; k++) {
        html += `<div class="${dish_class}"></div>`;
    }

    // THE WRAPPER ONLY CARRIES THE COLOR OF THE BATCH
    return `<div class="${wrapper_class}" style="--hue:${hue}">${html}</div>`;
}

// ===== "WHY?" EXPLAINER =====
// Gives a plain-language reason for ONE scheduling decision (one timeline block)

// HOW MUCH WASHING EVERY BATCH STILL NEEDED RIGHT BEFORE BLOCK i STARTED
function storyRemaining(i) {
    const chart = simulation_result["gantt_chart"];
    const rem = {};

    for (const p of process_data) {
        rem[p["process"]] = Number(p["burst_time"]);
    }

    for (let k = 0; k < i; k++) {
        if (chart[k]["process"] !== "IDLE") {
            rem[chart[k]["process"]] -= chart[k]["end"] - chart[k]["start"];
        }
    }

    return rem;
}

// WHY THE DISHWASHER STAYED EMPTY
function storyIdleWhy(b, rem) {
    const upcoming = process_data
        .filter(p => rem[p["process"]] > 0 && Number(p["arrival_time"]) > b["start"])
        .map(p => Number(p["arrival_time"]));
    const next = upcoming.length ? Math.min(...upcoming) : null;
    const until = next !== null ? ` until the next batch reached the sink at time ${next}` : "";

    return `
        <p><strong>Story:</strong> No dirty batch was waiting at time ${b["start"]}, so the dishwasher stayed empty${until}.</p>
        <p><strong>OS term:</strong> The Ready queue was empty, so the CPU sat idle (CPU idle time).</p>`;
}

// WHY THIS BATCH WAS CHOSEN (DIFFERENT FOR EVERY ALGORITHM)
function storyReason(chosen, others, rem) {
    const algo = simulation_algorithm;
    const list = fn => others.map(p => `${p["name"]} (${fn(p)})`).join(", ");

    // THE ONLY BATCH WAITING
    if (others.length === 0) {
        return `${storyLabel(chosen)} was the only batch waiting, so there was no choice to make.`;
    }

    if (algo === "FCFS") {
        return `First Come, First Served washes batches in the order they reached the sink. ${storyLabel(chosen)} arrived at time ${chosen["arrival_time"]}, earlier than the others still waiting: ${list(p => "arrived " + p["arrival_time"])}. Nobody is allowed to skip the line.`;
    }

    if (algo === "SJF") {
        const mine = rem[chosen["process"]];
        const tied = others.filter(p => rem[p["process"]] === mine);
        let reason = `Shortest Job First picks the batch that needs the least washing time. ${storyLabel(chosen)} needed only ${storyUnits(mine)}, compared with: ${list(p => storyUnits(rem[p["process"]]))}.`;

        if (tied.length) {
            reason += ` (It tied with ${tied.map(p => p["name"]).join(", ")}; the scheduler's tie-break rule decided.)`;
        }
        return reason;
    }

    if (algo === "Priority") {
        const tied = others.filter(p => p["priority"] === chosen["priority"]);
        let reason = `Priority scheduling washes the most urgent batch first (1 = most urgent). ${storyLabel(chosen)} had priority ${chosen["priority"]}, versus: ${list(p => "priority " + p["priority"])}.`;

        if (tied.length) {
            reason += ` (It tied with ${tied.map(p => p["name"]).join(", ")}; the scheduler's tie-break rule decided.)`;
        }
        return reason;
    }

    if (algo === "Round Robin") {
        return `Round Robin gives every batch a fair turn. ${storyLabel(chosen)} was at the front of the queue, so it went in next. Still waiting behind it: ${list(p => storyUnits(rem[p["process"]]) + " left")}.`;
    }

    return `${storyLabel(chosen)} was selected by the ${algo} scheduler.`;
}

// WHAT HAPPENED AT THE END OF THE BLOCK
function storyEnding(chosen, dur, after) {
    if (after === 0) {
        return `It finished after ${storyUnits(dur)} and went to the clean rack (state: Running → Terminated).`;
    }

    if (simulation_algorithm === "Round Robin") {
        return `The ${storyUnits(Number(simulation_quantum))} turn ran out, so the batch went back to the end of the queue with ${storyUnits(after)} left (state: Running → Ready).`;
    }

    return `It was stopped after ${storyUnits(dur)} with ${storyUnits(after)} still to wash (state: Running → Ready).`;
}

// CONTEXT SWITCH NOTE (ONLY WHEN THE DISHWASHER CHANGED BATCH)
function storySwitchNote(i, chosen) {
    const chart = simulation_result["gantt_chart"];
    const prev = i > 0 ? chart[i - 1] : null;

    if (!prev || prev["process"] === "IDLE" || prev["process"] === chosen["process"]) {
        return "";
    }

    const prev_p = process_data.find(p => p["process"] === prev["process"]);
    return `<p><strong>Context switch:</strong> The dishwasher was unloaded (${storyLabel(prev_p)}) and loaded with ${storyLabel(chosen)}. In the OS, the kernel saved ${prev["process"]}'s registers into its PCB and loaded ${chosen["process"]}'s.</p>`;
}

// THE FULL "WHY?" TEXT OF ONE TIMELINE BLOCK
function storyWhy(i) {
    const b = simulation_result["gantt_chart"][i];
    const rem = storyRemaining(i);

    // IDLE BLOCK
    if (b["process"] === "IDLE") {
        return storyIdleWhy(b, rem);
    }

    // THE BATCH THAT WAS CHOSEN, AND THE ONES STILL WAITING
    const chosen = process_data.find(p => p["process"] === b["process"]);
    const others = process_data.filter(p =>
        p["process"] !== b["process"] &&
        Number(p["arrival_time"]) <= b["start"] &&
        rem[p["process"]] > 0);

    const dur = b["end"] - b["start"];
    const after = rem[chosen["process"]] - dur;

    return `
        <p><strong>Decision at time ${b["start"]}:</strong> ${storyLabel(chosen)} is washed for ${storyUnits(dur)}.</p>
        <p><strong>Why?</strong> ${storyReason(chosen, others, rem)}</p>
        ${storySwitchNote(i, chosen)}
        <p><strong>Result:</strong> ${storyEnding(chosen, dur, after)}</p>
        <p><strong>OS term:</strong> The ${simulation_algorithm} scheduler dispatched ${chosen["process"]} from the Ready queue to the CPU (Ready → Running).</p>`;
}

// ===== TIME MACHINE =====
function storyStopReplay() {
    if (story_play_timer !== null) {
        clearInterval(story_play_timer);
        story_play_timer = null;
    }
}

// JUMP TO A TIME UNIT (reaching the live time means "follow live" again)
function storySetTime(value) {
    const live = storyLiveEnd();
    const v = Math.max(0, Math.min(Number(value), live));
    story_time = v >= live ? null : v;
}

function storyPlayPause() {
    // PRESSING REPLAY WHILE REPLAYING = PAUSE
    if (story_play_timer !== null) {
        storyStopReplay();
        drawStory();
        return;
    }

    // NOTHING TO REPLAY YET
    if (storyLiveEnd() === 0) {
        return;
    }

    // ALREADY AT THE END, SO REPLAY FROM THE BEGINNING
    if (story_time === null) {
        story_time = 0;
    }

    // IF THE SPEED CONTROL IS MISSING, USE 700 ms
    const speedEl = document.querySelector('#story-tm-speed');
    const delay = speedEl ? Number(speedEl.value) : 700;

    // GO FORWARD ONE TIME UNIT EVERY TICK
    story_play_timer = setInterval(() => {
        if (!document.querySelector('#story-root')) {
            storyStopReplay();
            return;
        }

        const t = storyTime();

        if (t >= storyLiveEnd()) {
            storyStopReplay();
            story_time = null;
        } else {
            storySetTime(t + 1);
            if (story_time === null) {
                storyStopReplay();
            }
        }
        drawStory();
    }, delay);

    drawStory();
}

// ===== DRAWING =====
// WAITING QUEUE CARD
function drawStoryQueue(snap) {
    let queue_html = "";

    // ONE ITEM FOR EVERY BATCH WAITING IN LINE
    snap.line.forEach((p, n) => {
        const priority_text = snap.algo === "Priority" ? ` · priority ${p["priority"]}` : "";
        const next_text = n === 0 ? " · next" : "";
        const back_text = p["process"] === snap.washer_pid ? " · back in line" : "";

        queue_html += `
            <!-- BATCH WAITING IN LINE -->
            <div class="sv-item">
                <!-- DISHES OF THE BATCH -->
                ${storyStack(snap.left(p), storyHue(p["process"]))}
                <!-- NAME AND PID -->
                <div class="sv-pill">${p["name"]}<br><small>(${p["process"]})</small></div>
                <!-- TIME LEFT, PRIORITY, NEXT -->
                <small class="sv-sub">${storyUnits(snap.left(p))} left${priority_text}${next_text}${back_text}</small>
            </div>`;
    });

    // NOBODY IS WAITING
    if (queue_html === "") {
        queue_html = `<div class="sv-empty">No dirty batches waiting.</div>`;
    }

    // BATCHES THAT HAVE NOT REACHED THE SINK YET
    const coming_html = snap.coming.length
        ? `<div class="sv-coming">On the way: ${snap.coming.map(p => `${p["name"]} (${p["process"]}, reaches sink at ${p["arrival_time"]})`).join(" · ")}</div>`
        : "";

    document.querySelector('#story-queue').innerHTML = queue_html + coming_html;
}

// WASHING STATION CARD
function drawStoryStation(snap) {
    let station_title = "";
    let time_left_text = "";
    let percent = 0;
    let running = false;
    let machine_hue = 210;

    // NO SIMULATION YET
    if (simulation_result === null || gantt_shown === 0) {
        station_title = "The dishwasher is ready.";
        time_left_text = "Run the simulation in OS View (Start or Step), then come back.";

    // SIMULATION STARTED BUT TIME IS STILL 0
    } else if (snap.last === null) {
        station_title = "The dishwasher is ready.";
        time_left_text = "Nothing has been washed yet (time 0).";

    // IDLE BLOCK
    } else if (snap.washer_pid === null) {
        station_title = "Dishwasher is empty.";
        time_left_text = "Waiting for the next batch.";

    // A BATCH IS INSIDE THE DISHWASHER
    } else {
        const p = process_data.find(x => x["process"] === snap.washer_pid);
        const burst = Number(p["burst_time"]);
        const left = snap.left(p);

        percent = Math.round(((burst - left) / burst) * 100);
        machine_hue = storyHue(p["process"]);
        running = left > 0;
        station_title = (left === 0 ? "Just finished: " : "Currently washing: ") + storyLabel(p);
        time_left_text = left === 0 ? "Clean! Moving to the rack." : `Time Left: ${storyUnits(left)}`;
    }

    // BUBBLES ONLY WHILE A BATCH IS BEING WASHED
    const bubbles = running ? `<i class="sv-bubble"></i><i class="sv-bubble"></i><i class="sv-bubble"></i>` : "";
    const dishes = snap.washer_pid !== null ? storyStack(3, machine_hue) : "";

    document.querySelector('#story-station').innerHTML = `
        <!-- DISHWASHER -->
        <div class="sv-washer">
            <!-- THREE LITTLE BUTTONS ON TOP -->
            <div class="sv-washer-top"><span></span><span></span><span></span></div>
            <!-- ROUND DOOR -->
            <div class="sv-washer-door">
                <!-- GLASS WITH WATER, BUBBLES AND DISHES -->
                <div class="sv-washer-glass">${bubbles}${dishes}</div>
            </div>
        </div>
        <!-- WHAT IS BEING WASHED -->
        <p class="sv-station-title">${station_title}</p>
        <!-- PROGRESS BAR -->
        <div class="sv-progress">
            <div class="sv-progress-fill" style="--percent:${percent}%"></div>
            <span>${percent}%</span>
        </div>
        <!-- TIME LEFT -->
        <p class="sv-sub">${time_left_text}</p>`;
}

// COMPLETED BATCHES CARD
function drawStoryDone(snap) {
    let done_html = "";

    // ONE ITEM FOR EVERY CLEAN BATCH
    snap.done.forEach(p => {
        done_html += `
            <!-- CLEAN BATCH -->
            <div class="sv-item">
                <!-- DISHES IN THE CLEAN RACK -->
                ${storyStack(Number(p["burst_time"]), storyHue(p["process"]), true)}
                <!-- NAME AND PID -->
                <div class="sv-pill">${p["name"]}<br><small>(${p["process"]})</small></div>
            </div>`;
    });

    // NOTHING IS CLEAN YET
    if (done_html === "") {
        done_html = `<div class="sv-empty">Nothing clean yet.</div>`;
    }

    document.querySelector('#story-done').innerHTML = done_html;
}

// DISHWASHING TIMELINE: the same Gantt blocks as the OS View (click a block for "Why?")
// Blocks after the Time Machine time are faded, the block at that time is part-filled
function drawStoryTimeline(snap) {
    let timeline = "";

    snap.blocks.forEach((b, i) => {
        const idle = b["process"] === "IDLE";

        // HOW MUCH OF THIS BLOCK THE TIME MACHINE HAS REACHED (0 - 100)
        const done_part = Math.max(0, Math.min(1, (snap.t - b["start"]) / (b["end"] - b["start"]))) * 100;

        // COLORS ARE IN story-view.css, THE CLASSES ONLY SAY WHICH ONE TO USE
        const block_class = "sv-block" + (idle ? " sv-block-idle" : "") + (i === story_why_index ? " sv-block-picked" : "");

        timeline += `
            <!-- BLOCK, SAME AS IN THE OS VIEW GANTT (CLICK FOR "WHY?", WIDER = LONGER BLOCK) -->
            <div class="${block_class}" data-why="${i}" title="Click: why was this chosen?" style="--length:${b["end"] - b["start"]}; --done:${done_part}%">
                <!-- PID -->
                <strong>${b["process"]}</strong><br>
                <!-- START - END -->
                <small>${b["start"]} - ${b["end"]}</small>
            </div>`;
    });

    document.querySelector('#story-timeline').innerHTML = timeline ||
        `<div class="sv-empty">The timeline appears here after you run the simulation in OS View.</div>`;
}

// TIME MACHINE CONTROLS (static elements, only their values change)
function drawStoryTimeMachine(snap) {
    const slider = document.querySelector('#story-tm-slider');
    slider.max = snap.live;
    slider.value = snap.t;
    slider.disabled = snap.live === 0;

    document.querySelector('#story-tm-label').textContent = story_time === null
        ? `Live · time ${snap.t}`
        : `Replay · time ${snap.t} of ${snap.live}`;

    document.querySelector('#story-tm-play').textContent = story_play_timer !== null ? "Pause" : "Replay";
}

// WHAT'S HAPPENING CARD
function drawStoryHappening(snap, finished_all) {
    let happening = "";

    if (simulation_result === null || gantt_shown === 0) {
        happening = "Add batches and press Start or Step in OS View. The result shows up here as a story.";

    } else if (snap.t === 0) {
        happening = "Time 0: nothing has been washed yet.";

    } else if (finished_all) {
        happening = "All batches are clean! The dishwasher is done for now.";

    } else if (snap.washer_pid === null) {
        happening = `At time ${snap.t} the dishwasher is empty, waiting for the next batch to reach the sink.`;

    } else {
        const p = process_data.find(x => x["process"] === snap.washer_pid);
        const waiting = snap.line.filter(x => x["process"] !== snap.washer_pid).length;
        const washing_text = snap.left(p) === 0 ? "just finished washing." : "is being washed.";
        const waiting_text = waiting
            ? `${waiting} other batch${waiting === 1 ? " is" : "es are"} waiting in line.`
            : "No other batch is waiting.";

        happening = `At time ${snap.t}, ${p["name"]} (${p["process"]}) ${washing_text} ${waiting_text}`;
    }

    if (story_time !== null) {
        happening += " (You are viewing the past with the Time Machine.)";
    }

    document.querySelector('#story-happening').textContent = happening;
}

// KEY TAKEAWAY CARD
function drawStoryTakeaway(snap, finished_all) {
    const takeaway = document.querySelector('#story-takeaway');

    // EVERYTHING IS CLEAN: SHOW THE FINAL NUMBERS
    if (finished_all) {
        let switches = 0;
        for (let k = 1; k < snap.chart.length; k++) {
            const a = snap.chart[k - 1]["process"], c = snap.chart[k]["process"];
            if (a !== "IDLE" && c !== "IDLE" && a !== c) switches++;
        }

        takeaway.innerHTML =
            `Average wait in queue: <strong>${simulation_result["average_waiting"].toFixed(2)}</strong> · ` +
            `Average time until clean: <strong>${simulation_result["average_turnaround"].toFixed(2)}</strong> · ` +
            `Dishwasher busy: <strong>${simulation_result["cpu_utilization"].toFixed(2)}%</strong> · ` +
            `Batch swaps: <strong>${switches}</strong>`;
        return;
    }

    // STILL RUNNING: SHOW THE IDEA OF THE ALGORITHM
    takeaway.innerHTML =
        `<strong>${story_scenario.algorithm_names[snap.algo] || snap.algo}:</strong> ${story_scenario.algorithm_ideas[snap.algo] || ""}`;
}

// WHY? CARD
function drawStoryWhy(snap) {
    const why_box = document.querySelector('#story-why');

    if (story_why_index !== null && story_why_index < snap.blocks.length) {
        why_box.innerHTML = `<h4>Why? <small>(decision ${story_why_index + 1} of ${snap.chart.length})</small></h4>` + storyWhy(story_why_index);

    } else {
        why_box.innerHTML = `<h4>Why?</h4><p class="sv-empty">Click any block in the timeline to see why the scheduler made that choice.</p>`;
    }
}

// DRAWS THE WHOLE STORY VIEW
function drawStory() {
    const root = document.querySelector('#story-root');
    if (!root) {
        return; // Story View is not on the screen right now
    }

    // A NEW/RESET SIMULATION CLEARS THE TIME MACHINE AND THE WHY? CARD
    if (simulation_result === null || gantt_shown === 0) {
        story_why_index = null;
        story_time = null;
        storyStopReplay();
    }

    const snap = storySnapshot();
    const finished_all = simulation_result !== null && snap.chart.length > 0 &&
        gantt_shown >= snap.chart.length && snap.t >= snap.live;

    // HEADER BADGE
    document.querySelector('#story-badge').textContent =
        story_scenario.algorithm_names[snap.algo] || snap.algo;

    // THE THREE CARDS
    drawStoryQueue(snap);
    drawStoryStation(snap);
    drawStoryDone(snap);

    // TIMELINE AND TIME MACHINE
    drawStoryTimeline(snap);
    drawStoryTimeMachine(snap);

    // BOTTOM CARDS
    drawStoryHappening(snap, finished_all);
    drawStoryTakeaway(snap, finished_all);
    drawStoryWhy(snap);
    storySave();
}

function storySetup() {
    // START BUTTON IN TIME MACHINE
    document.querySelector('#story-tm-start')
      .addEventListener('click', () => {
        storyStopReplay();
        storySetTime(0);
        drawStory();
      });

    // BACK BY 1 BUTTON IN TIME MACHINE
    document.querySelector('#story-tm-back')
      .addEventListener('click', () => {
        storyStopReplay();
        storySetTime(storyTime() - 1);
        drawStory();
      });

    // BUTTON REPLAY
    document.querySelector('#story-tm-play')
      .addEventListener('click', () => {
        storyPlayPause();
      });

    // FORWARD BY 1 BUTTON IN TIME MACHINE
    document.querySelector('#story-tm-next')
      .addEventListener('click', () => {
        storyStopReplay();
        storySetTime(storyTime() + 1);
        drawStory();
      });

    // LIVE BUTTON
    document.querySelector('#story-tm-live')
      .addEventListener('click', () => {
        storyStopReplay();
        story_time = null;
        drawStory();
      });

    document.querySelector('#story-tm-slider')
      .addEventListener('input', (event) => {
        storyStopReplay();
        storySetTime(event.target.value);
        drawStory();
      });

    document.querySelector('#story-root')
      .addEventListener('click', (event) => {
        const target = event.target.closest('[data-why]');
        if (!target) return;
        story_why_index = Number(target.dataset.why);
        drawStory();
      });

    const speed_select = document.querySelector('#story-tm-speed');
    speed_select.value = story_speed;
    speed_select.addEventListener('change', () => {
        story_speed = speed_select.value;
        storySave();
    });

    drawStory();
}