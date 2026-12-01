// =====================================================================
//  STORY VIEW - Dishwashing Scenario
//  (Scenario Skin + Dual View + "Why?" Explainer + Time Machine)
//  Save as scripts/storyview.js and load it AFTER platos.js.
//
//  The Story View only DISPLAYS the result. You run the simulation
//  (Start / Step / Reset, add processes) in the OS View. This file reads
//  the same data (process_data, simulation_result, simulation_algorithm,
//  gantt_shown, simulation_quantum), so both views always agree.
//  The Time Machine lives here: it rewinds/replays the SAME result to any
//  earlier time unit without touching the simulation itself.
// =====================================================================

// ---------- 1. SCENARIO (Story <-> OS term mapping) ----------
const story_scenario = {
    title: "Dishwashing Scenario",
    subtitle: "Same scheduling result, just a simpler story!",
    terms: [
        { story: "Batch of dirty dishes",                     os: "Process (PCB)" },
        { story: "Batch number (Batch 1 = P1)",               os: "PID" },
        { story: "The dishwasher",                            os: "CPU" },
        { story: "Person deciding which batch goes in next",  os: "Scheduler / dispatcher" },
        { story: "Dishes waiting to be washed",               os: "Ready queue" },
        { story: "Time the batch reaches the sink",           os: "Arrival time" },
        { story: "Washing time needed",                       os: "CPU burst time" },
        { story: "Washing time left",                         os: "Remaining time" },
        { story: "Urgent batch (1 = wash first)",             os: "Priority" },
        { story: "Max washing time per turn",                 os: "Time quantum (Round Robin)" },
        { story: "Unload one batch, load another",            os: "Context switch" },
        { story: "Dishwasher is empty and waiting",           os: "CPU idle" },
        { story: "Batch has not reached the sink yet",        os: "New" },
        { story: "Batch is waiting in the queue",             os: "Ready" },
        { story: "Batch is inside the dishwasher",            os: "Running" },
        { story: "Batch is soaking / waiting for hot water",  os: "Waiting (I/O)" },
        { story: "Clean and on the rack",                     os: "Terminated" },
        { story: "Time spent waiting in the queue",           os: "Waiting time" },
        { story: "Time from reaching the sink to being clean", os: "Turnaround time" },
        { story: "% of time the dishwasher was running",      os: "CPU utilization" },
        { story: "Rewind / replay the dishwashing",           os: "Time Machine (replay of the simulation)" }
    ],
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

let story_why_index = null;    // which timeline block the user clicked "Why?" on
let story_time = null;         // Time Machine: null = follow the live simulation, number = replay at that time unit
let story_play_timer = null;   // Time Machine replay timer
let story_pref_algorithm = "FCFS";   // last algorithm picked in the OS View (before any run)

// remember the algorithm chosen in the OS View so the badge is right before Start
document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'algorithm') {
        story_pref_algorithm = event.target.value;
    }
});

// ---------- 2. HELPERS ----------
function storyUnits(n) {
    return `${n} unit${n === 1 ? "" : "s"}`;
}

function storyLabel(p) {
    return `<strong>${p["name"]}</strong> <small>(${p["process"]})</small>`;
}

function storyHue(pid) {
    const idx = process_data.findIndex(p => p["process"] === pid);
    return (Math.max(idx, 0) * 67 + 210) % 360;
}

function storyAlgorithm() {
    return simulation_algorithm !== "" ? simulation_algorithm : story_pref_algorithm;
}

// the last time unit the live simulation has reached so far
function storyLiveEnd() {
    if (simulation_result === null || gantt_shown === 0) {
        return 0;
    }
    const chart = simulation_result["gantt_chart"];
    return chart[Math.min(gantt_shown, chart.length) - 1]["end"];
}

// the time the Story View is showing right now (live time, or the Time Machine time)
function storyTime() {
    const live = storyLiveEnd();
    return story_time === null ? live : Math.max(0, Math.min(story_time, live));
}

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

    const coming = process_data.filter(p => arrival(p) > t);
    const done = process_data.filter(p => arrival(p) <= t && left(p) === 0);
    // a batch that is in the middle of its turn is inside the dishwasher, not waiting in line
    const mid_turn = washer_pid !== null && t < last["end"] ? washer_pid : null;
    const line = process_data.filter(p => arrival(p) <= t && left(p) > 0 && p["process"] !== mid_turn);

    // order the queue the way the chosen algorithm would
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

// a little stack of dishes drawn with CSS
function storyStack(count, hue, standing = false) {
    const n = Math.min(Math.max(count, 1), 5);
    let plates = "";
    for (let k = 0; k < n; k++) {
        plates += standing
            ? `<div class="sv-plate-standing" style="left:${6 + k * 13}px; background:hsl(${hue} 70% 94%); border-color:hsl(${hue} 60% 55%);"></div>`
            : `<div class="sv-plate" style="bottom:${k * 9}px; background:hsl(${hue} 70% 94%); border-color:hsl(${hue} 60% 55%);"></div>`;
    }
    return `<div class="${standing ? "sv-rack-stack" : "sv-stack"}">${plates}</div>`;
}

// ---------- 3. "WHY?" EXPLAINER ----------
// Gives a plain-language reason for ONE scheduling decision (one timeline block)
function storyWhy(i) {
    const chart = simulation_result["gantt_chart"];
    const b = chart[i];
    const algo = simulation_algorithm;

    // remaining time of every batch right BEFORE this block started
    const rem = {};
    for (const p of process_data) rem[p["process"]] = Number(p["burst_time"]);
    for (let k = 0; k < i; k++) {
        if (chart[k]["process"] !== "IDLE") {
            rem[chart[k]["process"]] -= chart[k]["end"] - chart[k]["start"];
        }
    }

    // ----- idle block -----
    if (b["process"] === "IDLE") {
        const upcoming = process_data
            .filter(p => rem[p["process"]] > 0 && Number(p["arrival_time"]) > b["start"])
            .map(p => Number(p["arrival_time"]));
        const next = upcoming.length ? Math.min(...upcoming) : null;
        return `
            <p><strong>Story:</strong> 😴 No dirty batch was waiting at time ${b["start"]}, so the dishwasher stayed empty${next !== null ? ` until the next batch reached the sink at time ${next}` : ""}.</p>
            <p><strong>OS term:</strong> The Ready queue was empty, so the CPU sat idle (CPU idle time).</p>`;
    }

    const chosen = process_data.find(p => p["process"] === b["process"]);
    const others = process_data.filter(p =>
        p["process"] !== b["process"] &&
        Number(p["arrival_time"]) <= b["start"] &&
        rem[p["process"]] > 0);

    const list = fn => others.map(p => `${p["name"]} (${fn(p)})`).join(", ");
    let reason = "";

    if (others.length === 0) {
        reason = `${storyLabel(chosen)} was the only batch waiting, so there was no choice to make.`;
    } else if (algo === "FCFS") {
        reason = `First Come, First Served washes batches in the order they reached the sink. ${storyLabel(chosen)} arrived at time ${chosen["arrival_time"]}, earlier than the others still waiting: ${list(p => "arrived " + p["arrival_time"])}. Nobody is allowed to skip the line.`;
    } else if (algo === "SJF") {
        const mine = rem[chosen["process"]];
        const tied = others.filter(p => rem[p["process"]] === mine);
        reason = `Shortest Job First picks the batch that needs the least washing time. ${storyLabel(chosen)} needed only ${storyUnits(mine)}, compared with: ${list(p => storyUnits(rem[p["process"]]))}.`;
        if (tied.length) {
            reason += ` (It tied with ${tied.map(p => p["name"]).join(", ")}; the scheduler's tie-break rule decided.)`;
        }
    } else if (algo === "Priority") {
        const tied = others.filter(p => p["priority"] === chosen["priority"]);
        reason = `Priority scheduling washes the most urgent batch first (1 = most urgent). ${storyLabel(chosen)} had priority ${chosen["priority"]}, versus: ${list(p => "priority " + p["priority"])}.`;
        if (tied.length) {
            reason += ` (It tied with ${tied.map(p => p["name"]).join(", ")}; the scheduler's tie-break rule decided.)`;
        }
    } else if (algo === "Round Robin") {
        reason = `Round Robin gives every batch a fair turn. ${storyLabel(chosen)} was at the front of the queue, so it went in next. Still waiting behind it: ${list(p => storyUnits(rem[p["process"]]) + " left")}.`;
    } else {
        reason = `${storyLabel(chosen)} was selected by the ${algo} scheduler.`;
    }

    // what happened at the end of the block
    const dur = b["end"] - b["start"];
    const after = rem[chosen["process"]] - dur;
    let ending = "";
    if (after === 0) {
        ending = `It finished after ${storyUnits(dur)} and went to the clean rack (state: Running → Terminated).`;
    } else if (algo === "Round Robin") {
        ending = `The ${storyUnits(Number(simulation_quantum))} turn ran out, so the batch went back to the end of the queue with ${storyUnits(after)} left (state: Running → Ready).`;
    } else {
        ending = `It was stopped after ${storyUnits(dur)} with ${storyUnits(after)} still to wash (state: Running → Ready).`;
    }

    // context switch?
    let sw = "";
    const prev = i > 0 ? chart[i - 1] : null;
    if (prev && prev["process"] !== "IDLE" && prev["process"] !== b["process"]) {
        const prev_p = process_data.find(p => p["process"] === prev["process"]);
        sw = `<p><strong>Context switch:</strong> 🔄 The dishwasher was unloaded (${storyLabel(prev_p)}) and loaded with ${storyLabel(chosen)}. In the OS, the kernel saved ${prev["process"]}'s registers into its PCB and loaded ${chosen["process"]}'s.</p>`;
    }

    return `
        <p><strong>Decision at time ${b["start"]}:</strong> ${storyLabel(chosen)} is washed for ${storyUnits(dur)}.</p>
        <p><strong>Why?</strong> ${reason}</p>
        ${sw}
        <p><strong>Result:</strong> ${ending}</p>
        <p><strong>OS term:</strong> The ${algo} scheduler dispatched ${chosen["process"]} from the Ready queue to the CPU (Ready → Running).</p>`;
}

// ---------- 4. TIME MACHINE ----------
function storyStopReplay() {
    if (story_play_timer !== null) {
        clearInterval(story_play_timer);
        story_play_timer = null;
    }
}

// jump to a time unit (reaching the live time means "follow live" again)
function storySetTime(value) {
    const live = storyLiveEnd();
    const v = Math.max(0, Math.min(Number(value), live));
    story_time = v >= live ? null : v;
}

function storyPlayPause() {
    if (story_play_timer !== null) {
        storyStopReplay();
        drawStory();
        return;
    }
    if (storyLiveEnd() === 0) {
        return;
    }
    if (story_time === null) {
        story_time = 0;   // already at the end, so replay from the beginning
    }
    const delay = Number(document.querySelector('#story-tm-speed').value);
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

// ---------- 5. DRAWING ----------
function drawStory() {
    const root = document.querySelector('#story-root');
    if (!root) {
        return; // Story View is not on the screen right now
    }

    // a new/reset simulation clears the Time Machine and the Why? panel
    if (simulation_result === null || gantt_shown === 0) {
        story_why_index = null;
        story_time = null;
        storyStopReplay();
    }

    const snap = storySnapshot();
    const total_blocks = snap.chart.length;
    const finished_all = simulation_result !== null && total_blocks > 0 &&
        gantt_shown >= total_blocks && snap.t >= snap.live;

    // header badge
    document.querySelector('#story-badge').textContent =
        story_scenario.algorithm_names[snap.algo] || snap.algo;

    // ----- Waiting Queue -----
    let queue_html = "";
    snap.line.forEach((p, n) => {
        const back = p["process"] === snap.washer_pid ? " · ↩ back in line" : "";
        queue_html += `
            <div class="sv-item">
                ${storyStack(snap.left(p), storyHue(p["process"]))}
                <div class="sv-pill">${p["name"]}<br><small>(${p["process"]})</small></div>
                <small class="sv-sub">${storyUnits(snap.left(p))} left${snap.algo === "Priority" ? " · priority " + p["priority"] : ""}${n === 0 ? " · ⭐ next" : ""}${back}</small>
            </div>`;
    });
    if (queue_html === "") {
        queue_html = `<div class="sv-empty">No dirty batches waiting.</div>`;
    }
    const coming_html = snap.coming.length
        ? `<div class="sv-coming">On the way: ${snap.coming.map(p => `${p["name"]} (${p["process"]}, reaches sink at ${p["arrival_time"]})`).join(" · ")}</div>`
        : "";

    // ----- Washing Station -----
    let station_title = "";
    let percent = 0;
    let time_left_html = "";
    let running = false;
    let machine_hue = 210;

    if (simulation_result === null || gantt_shown === 0) {
        station_title = "The dishwasher is ready.";
        time_left_html = "Run the simulation in OS View (Start or Step), then come back.";
    } else if (snap.last === null) {
        station_title = "The dishwasher is ready.";
        time_left_html = "Nothing has been washed yet (time 0).";
    } else if (snap.washer_pid === null) {
        station_title = "😴 Dishwasher is empty.";
        time_left_html = "Waiting for the next batch.";
    } else {
        const p = process_data.find(x => x["process"] === snap.washer_pid);
        const burst = Number(p["burst_time"]);
        const left = snap.left(p);
        percent = Math.round(((burst - left) / burst) * 100);
        machine_hue = storyHue(p["process"]);
        running = left > 0;
        station_title = (left === 0 ? "Just finished: " : "Currently washing: ") + storyLabel(p);
        time_left_html = left === 0 ? "✅ Clean! Moving to the rack." : `Time Left: ${storyUnits(left)}`;
    }

    const station_html = `
        <div class="sv-washer">
            <div class="sv-washer-top"><span></span><span></span><span></span></div>
            <div class="sv-washer-door">
                <div class="sv-washer-glass">
                    ${running ? `<i class="sv-bubble" style="left:18%; animation-delay:0s"></i>
                                 <i class="sv-bubble" style="left:45%; animation-delay:.7s"></i>
                                 <i class="sv-bubble" style="left:70%; animation-delay:1.4s"></i>` : ""}
                    ${snap.washer_pid !== null ? storyStack(3, machine_hue) : ""}
                </div>
            </div>
        </div>
        <p class="sv-station-title">${station_title}</p>
        <div class="sv-progress"><div class="sv-progress-fill" style="width:${percent}%"></div><span>${percent}%</span></div>
        <p class="sv-sub">${time_left_html}</p>`;

    // ----- Completed Batches -----
    let done_html = "";
    snap.done.forEach(p => {
        done_html += `
            <div class="sv-item">
                ${storyStack(Number(p["burst_time"]), storyHue(p["process"]), true)}
                <div class="sv-pill">${p["name"]}<br><small>(${p["process"]})</small></div>
            </div>`;
    });
    if (done_html === "") {
        done_html = `<div class="sv-empty">Nothing clean yet.</div>`;
    }

    document.querySelector('#story-queue').innerHTML = queue_html + coming_html;
    document.querySelector('#story-station').innerHTML = station_html;
    document.querySelector('#story-done').innerHTML = done_html;

    // ----- Dishwashing Timeline (click a block for "Why?") -----
    // blocks after the Time Machine time are faded; the block at that time is part-filled
    let timeline = "";
    snap.blocks.forEach((b, i) => {
        const idle = b["process"] === "IDLE";
        const p = process_data.find(x => x["process"] === b["process"]);
        const hue = idle ? 0 : storyHue(b["process"]);
        const solid = idle ? "hsl(0 0% 85%)" : `hsl(${hue} 75% 78%)`;
        const faded = idle ? "hsl(0 0% 94%)" : `hsl(${hue} 30% 94%)`;
        const done_part = Math.max(0, Math.min(1, (snap.t - b["start"]) / (b["end"] - b["start"]))) * 100;
        const picked = i === story_why_index ? "box-shadow:0 0 0 3px #1f2a44;" : "";
        const is_last = i === snap.blocks.length - 1;
        timeline += `
            <div class="sv-seg" style="flex:${b["end"] - b["start"]};">
                <div class="sv-block" data-why="${i}" title="Click: why was this chosen?"
                     style="background:linear-gradient(90deg, ${solid} ${done_part}%, ${faded} ${done_part}%); ${picked}">
                    ${idle ? "😴 Idle" : `<strong>${p ? p["name"] : b["process"]}</strong><br><small>(${b["process"]})</small>`}<br>
                    <small>${b["start"]} – ${b["end"]}</small>
                </div>
                <div class="sv-axis"><span>${b["start"]}</span>${is_last ? `<span>${b["end"]} Time</span>` : ""}</div>
            </div>`;
    });
    document.querySelector('#story-timeline').innerHTML = timeline ||
        `<div class="sv-empty">The timeline appears here after you run the simulation in OS View.</div>`;

    // ----- Time Machine controls (static elements, only their values change) -----
    const slider = document.querySelector('#story-tm-slider');
    slider.max = snap.live;
    slider.value = snap.t;
    slider.disabled = snap.live === 0;
    document.querySelector('#story-tm-label').textContent = story_time === null
        ? `Live · time ${snap.t}`
        : `Replay · time ${snap.t} of ${snap.live}`;
    document.querySelector('#story-tm-play').textContent = story_play_timer !== null ? "⏸ Pause" : "▶ Replay";

    // ----- bottom cards -----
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
        happening = `At time ${snap.t}, ${p["name"]} (${p["process"]}) ${snap.left(p) === 0 ? "just finished washing." : "is being washed."} ` +
            (() => {
                const waiting = snap.line.filter(x => x["process"] !== snap.washer_pid).length;
                return waiting ? `${waiting} other batch${waiting === 1 ? " is" : "es are"} waiting in line.` : "No other batch is waiting.";
            })();
    }
    if (story_time !== null) {
        happening += " (You are viewing the past with the Time Machine.)";
    }
    document.querySelector('#story-happening').textContent = happening;

    if (finished_all) {
        let switches = 0;
        for (let k = 1; k < total_blocks; k++) {
            const a = snap.chart[k - 1]["process"], c = snap.chart[k]["process"];
            if (a !== "IDLE" && c !== "IDLE" && a !== c) switches++;
        }
        document.querySelector('#story-takeaway').innerHTML =
            `Average wait in queue: <strong>${simulation_result["average_waiting"].toFixed(2)}</strong> · ` +
            `Average time until clean: <strong>${simulation_result["average_turnaround"].toFixed(2)}</strong> · ` +
            `Dishwasher busy: <strong>${simulation_result["cpu_utilization"].toFixed(2)}%</strong> · ` +
            `Batch swaps: <strong>${switches}</strong>`;
    } else {
        document.querySelector('#story-takeaway').innerHTML =
            `<strong>${story_scenario.algorithm_names[snap.algo] || snap.algo}:</strong> ${story_scenario.algorithm_ideas[snap.algo] || ""}`;
    }

    // ----- Why? panel -----
    const why_box = document.querySelector('#story-why');
    if (story_why_index !== null && story_why_index < snap.blocks.length) {
        why_box.innerHTML = `<h4>🤔 Why? <small>(decision ${story_why_index + 1} of ${total_blocks})</small></h4>` + storyWhy(story_why_index);
    } else {
        why_box.innerHTML = `<h4>🤔 Why?</h4><p class="sv-empty">Click any block in the timeline to see why the scheduler made that choice.</p>`;
    }
}

// ---------- 6. RENDERER ----------
function storyStyleOnce() {
    if (document.querySelector('#story-style')) return;
    const style = document.createElement('style');
    style.id = 'story-style';
    style.textContent = `
        #story-root { display:flex; flex-direction:column; gap:16px; }
        .sv-head { display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
        .sv-head h2 { margin:0; font-size:1.4rem; }
        .sv-head p { margin:2px 0 0; opacity:.85; }
        .sv-head-text { flex:1; min-width:220px; }
        .sv-badge { background:rgba(150,120,255,.35); border:1px solid rgba(180,160,255,.8);
                    border-radius:999px; padding:6px 14px; font-weight:bold; }
        .sv-switch { border-radius:999px; padding:8px 14px; cursor:pointer; font-weight:bold; }

        .sv-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:16px; }
        .sv-card { background:rgba(255,255,255,.92); color:#1f2a44; border-radius:16px;
                   padding:14px 16px; box-shadow:0 2px 10px rgba(0,0,0,.25); }
        .sv-card h3, .sv-card h4 { margin:0 0 10px; color:#1f2a44; }
        .sv-card small { color:#44506b; }
        .sv-queue-card  { background:linear-gradient(#eef3ff,#dfe8ff); }
        .sv-station-card{ background:linear-gradient(#eaf7ff,#d4ecfb); }
        .sv-done-card   { background:linear-gradient(#effaf0,#d9f3dd); }
        .sv-zone { display:flex; flex-wrap:wrap; gap:14px; justify-content:center; min-height:150px; align-items:flex-end; }
        .sv-item { display:flex; flex-direction:column; align-items:center; gap:6px; max-width:120px; text-align:center; }
        .sv-pill { background:#fff; border:1px solid #b8c4e6; border-radius:10px; padding:3px 10px; font-size:.85rem; font-weight:bold; }
        .sv-sub { color:#44506b; text-align:center; margin:4px 0 0; }
        .sv-empty { color:#6a7592; font-style:italic; align-self:center; }
        .sv-coming { width:100%; text-align:center; font-size:.8rem; color:#6a7592; margin-top:6px; }

        .sv-stack { position:relative; width:72px; height:62px; }
        .sv-plate { position:absolute; left:4px; width:64px; height:18px; border-radius:50%; border:2px solid; }
        .sv-rack-stack { position:relative; width:80px; height:62px; border-bottom:4px solid #4a5a7a; }
        .sv-plate-standing { position:absolute; bottom:4px; width:12px; height:52px; border-radius:50%; border:2px solid; }

        .sv-washer { width:170px; margin:0 auto; background:linear-gradient(#cfd8e6,#aab6c8); border-radius:14px;
                     padding:8px 10px 12px; box-shadow:inset 0 0 0 3px #8795ad; }
        .sv-washer-top { display:flex; gap:6px; margin-bottom:6px; }
        .sv-washer-top span { width:10px; height:10px; border-radius:50%; background:#6b7a96; }
        .sv-washer-door { background:#e4eaf3; border-radius:50%; padding:10px; width:130px; height:130px; margin:0 auto;
                          box-shadow:inset 0 0 0 4px #8795ad; }
        .sv-washer-glass { position:relative; width:100%; height:100%; border-radius:50%; overflow:hidden;
                           background:radial-gradient(circle at 35% 30%,#bfe4ff,#5aa7e8);
                           display:flex; align-items:flex-end; justify-content:center; padding-bottom:18px; }
        .sv-bubble { position:absolute; bottom:-10px; width:14px; height:14px; border-radius:50%;
                     background:rgba(255,255,255,.7); animation:sv-rise 2.1s infinite ease-in; }
        @keyframes sv-rise { to { transform:translateY(-130px); opacity:0; } }
        .sv-station-title { text-align:center; margin:10px 0 6px; font-weight:bold; }
        .sv-progress { position:relative; height:16px; background:#cfd8e6; border-radius:999px; overflow:hidden; margin:0 6px; }
        .sv-progress-fill { height:100%; background:linear-gradient(90deg,#27ae60,#6fdc8c); transition:width .4s; }
        .sv-progress span { position:absolute; right:8px; top:-1px; font-size:.75rem; font-weight:bold; color:#1f2a44; }

        .sv-timeline { display:flex; overflow-x:auto; padding-bottom:4px; }
        .sv-seg { min-width:84px; display:flex; flex-direction:column; }
        .sv-block { padding:10px 6px; text-align:center; border:1px solid rgba(31,42,68,.35);
                    cursor:pointer; color:#1f2a44; }
        .sv-block:hover { filter:brightness(1.07); }
        .sv-axis { display:flex; justify-content:space-between; font-size:.75rem; color:#44506b; padding:3px 2px 0; }

        .sv-tm-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
        .sv-tm-row button, .sv-tm-row select { padding:6px 12px; border-radius:8px; cursor:pointer;
                    border:1px solid #8795ad; background:#eef1f8; color:#1f2a44; font-weight:bold; }
        .sv-tm-row button:hover { background:#dde4f4; }
        #story-tm-slider { flex:1; min-width:180px; }
        #story-tm-label { font-weight:bold; min-width:150px; }

        .sv-info-card h4 { margin:0 0 6px; }
        .sv-info-card p { margin:0; }
        .sv-why p { margin:6px 0; }
        .sv-terms { width:100%; border-collapse:collapse; margin-top:8px; }
        .sv-terms th, .sv-terms td { text-align:left; padding:4px 8px; border-bottom:1px solid rgba(128,128,128,.3); }
        #js-dual-view { position:fixed; right:16px; bottom:16px; z-index:50; padding:10px 16px;
                        border-radius:999px; cursor:pointer; font-weight:bold; }
    `;
    document.head.appendChild(style);
}

function storyViewRenderer() {
    storyStyleOnce();

    document.querySelector('.js-content-renderer').innerHTML = `
        <div id="story-root">

            <div class="card">
                <div class="sv-head">
                    <div class="sv-head-text">
                        <h2>Story View – ${story_scenario.title}</h2>
                        <p>${story_scenario.subtitle}</p>
                    </div>
                    <span class="sv-badge" id="story-badge"></span>
                    <button class="sv-switch" id="sv-switch">Switch to OS View</button>
                </div>
            </div>

            <div class="sv-grid">
                <div class="sv-card sv-queue-card">
                    <h3>⏳ Waiting Queue <small>(Ready queue)</small></h3>
                    <div class="sv-zone" id="story-queue"></div>
                </div>
                <div class="sv-card sv-station-card">
                    <h3>🧼 Washing Station <small>(CPU)</small></h3>
                    <div id="story-station"></div>
                </div>
                <div class="sv-card sv-done-card">
                    <h3>✅ Completed Batches <small>(Terminated)</small></h3>
                    <div class="sv-zone" id="story-done"></div>
                </div>
            </div>

            <div class="sv-card">
                <h3>📅 Dishwashing Timeline <small>(click a block for "Why?")</small></h3>
                <div class="sv-timeline" id="story-timeline"></div>
            </div>

            <div class="sv-card">
                <h3>⏪ Time Machine <small>(rewind and replay any time unit)</small></h3>
                <div class="sv-tm-row">
                    <button id="story-tm-start" title="Go to time 0">⏮ Start</button>
                    <button id="story-tm-back" title="Go back 1 time unit">◀ −1</button>
                    <button id="story-tm-play" title="Replay from here">▶ Replay</button>
                    <button id="story-tm-next" title="Go forward 1 time unit">+1 ▶</button>
                    <button id="story-tm-live" title="Back to the live simulation">⏭ Live</button>
                    <select id="story-tm-speed" title="Replay speed">
                        <option value="1000">Slow</option>
                        <option value="600" selected>Normal</option>
                        <option value="250">Fast</option>
                    </select>
                </div>
                <div class="sv-tm-row" style="margin-top:10px;">
                    <input type="range" id="story-tm-slider" min="0" max="0" step="1" value="0" disabled>
                    <span id="story-tm-label">Live · time 0</span>
                </div>
            </div>

            <div class="sv-grid">
                <div class="sv-card sv-info-card">
                    <h4>💡 What's Happening</h4>
                    <p id="story-happening"></p>
                </div>
                <div class="sv-card sv-info-card">
                    <h4>⭐ Key Takeaway</h4>
                    <p id="story-takeaway"></p>
                </div>
                <div class="sv-card sv-info-card">
                    <h4>🔄 Same Simulation</h4>
                    <p>Both OS View and Story View show the same results, just in a different way.</p>
                </div>
            </div>

            <div class="sv-card sv-why" id="story-why"></div>
        </div>
    `;
    storySetup();
    updateDualViewButton();
}

function storySetup() {
    // Dual View button inside the Story View
    document.querySelector('#sv-switch').addEventListener('click', () => {
        storyStopReplay();
        operatingSystemRenderer();
    });

    // Time Machine controls
    document.querySelector('#story-tm-start').addEventListener('click', () => {
        storyStopReplay();
        storySetTime(0);
        drawStory();
    });
    document.querySelector('#story-tm-back').addEventListener('click', () => {
        storyStopReplay();
        storySetTime(storyTime() - 1);
        drawStory();
    });
    document.querySelector('#story-tm-next').addEventListener('click', () => {
        storyStopReplay();
        storySetTime(storyTime() + 1);
        drawStory();
    });
    document.querySelector('#story-tm-live').addEventListener('click', () => {
        storyStopReplay();
        story_time = null;
        drawStory();
    });
    document.querySelector('#story-tm-play').addEventListener('click', storyPlayPause);
    document.querySelector('#story-tm-slider').addEventListener('input', (event) => {
        storyStopReplay();
        storySetTime(event.target.value);
        drawStory();
    });

    // click a timeline block -> "Why?"
    document.querySelector('#story-root').addEventListener('click', (event) => {
        const target = event.target.closest('[data-why]');
        if (!target) return;
        story_why_index = Number(target.dataset.why);
        drawStory();
    });

    drawStory();
}

// ---------- 7. DUAL VIEW BUTTON (floating, shown while in OS View) ----------
const dual_view_button = document.createElement('button');
dual_view_button.id = 'js-dual-view';
dual_view_button.textContent = "Switch to Story View";

function updateDualViewButton() {
    const in_story = document.querySelector('#story-root') !== null;
    dual_view_button.style.display = in_story ? "none" : "block";
}

dual_view_button.addEventListener('click', storyViewRenderer);

document.body.appendChild(dual_view_button);
storyStyleOnce();
updateDualViewButton();

// keep the floating button right even when the user uses the sidebar buttons
new MutationObserver(updateDualViewButton)
    .observe(document.querySelector('.js-content-renderer'), { childList: true });
