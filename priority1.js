// Priority Scheduling Algorithm (non-preemptive, 1 = highest priority)
// Same structure as fcfs5.js and SJF1.js - same variable names, same order of steps.

// ===== Input =====
// This builds one process dictionary, like fcfs_create_process and sjf_create_process,
// with one extra field: the priority.
function priority_create_process(process_id, arrival_time, burst_time, priority) {
    return {
        "process": process_id,
        "arrival_time": parseInt(arrival_time, 10),   // int(input(...))
        "burst_time": parseInt(burst_time, 10),       // int(input(...))
        "priority": parseInt(priority, 10),           // int(input(...))
        "completion_time": 0,
        "turnaround_time": 0,
        "waiting_time": 0
    };
}

// ===== Scheduling =====
// process_data = the list of process dictionaries (each one has a "priority")
function priority_scheduling(process_data) {

    const num_processes = process_data.length;

    // Same early stop as FCFS and SJF
    if (num_processes === 0) {
        return null;
    }

    let current_time = 0;

    const completed_processes = [];
    const remaining_processes = [...process_data]; // process_data.copy()

    const gantt_chart = [];

    while (remaining_processes.length > 0) {

        const available_processes = [];

        for (const process of remaining_processes) {
            if (process["arrival_time"] <= current_time) {
                available_processes.push(process);
            }
        }

        if (available_processes.length === 0) {
            const next_arrival = Math.min(
                ...remaining_processes.map(process => process["arrival_time"])
            );

            gantt_chart.push({
                "process": "IDLE",
                "start": current_time,
                "end": next_arrival
            });

            current_time = next_arrival;
            continue;
        }

        // pick the smallest priority number (1 = highest priority)
        // tie: the earlier arrival wins, and if that is also equal the FIRST one in the list stays
        const current_process = available_processes.reduce(
            (highest, process) =>
                (process["priority"] < highest["priority"] ||
                (process["priority"] === highest["priority"] &&
                 process["arrival_time"] < highest["arrival_time"])) ? process : highest
        );

        const start_time = current_time;

        current_process["completion_time"] = current_time + current_process["burst_time"];

        gantt_chart.push({
            "process": current_process["process"],
            "start": start_time,
            "end": current_process["completion_time"]
        });

        current_process["turnaround_time"] = current_process["completion_time"] - current_process["arrival_time"];
        current_process["waiting_time"] = current_process["turnaround_time"] - current_process["burst_time"];

        current_time = current_process["completion_time"];

        completed_processes.push(current_process);
        remaining_processes.splice(remaining_processes.indexOf(current_process), 1); // remaining_processes.remove(...)
    }

    let total_burst_time = 0;

    for (const process of process_data) {
        total_burst_time += process["burst_time"];
    }

    const total_completion_time = Math.max(
        ...process_data.map(process => process["completion_time"])
    );

    const cpu_utilization = (total_burst_time / total_completion_time) * 100;

    // Totals and averages
    let total_turnaround = 0;
    let total_waiting = 0;

    for (const process of process_data) {
        total_waiting += process["waiting_time"];
        total_turnaround += process["turnaround_time"];
    }

    const average_turnaround = total_turnaround / num_processes;
    const average_waiting = total_waiting / num_processes;

    return {
        process_data,
        completed_processes,
        gantt_chart,
        total_turnaround,
        total_waiting,
        average_turnaround,
        average_waiting,
        cpu_utilization
    };
}

// ===== Display Results =====
// Returns ONE string (lines joined with "\n") for the <pre> in the Terminal view.

// center text in a given width (same helper idea as sjf_center)
function priority_center(text, width) {
    text = String(text);
    const total_padding = Math.max(0, width - text.length);
    const left = Math.floor(total_padding / 2);
    const right = total_padding - left;
    return " ".repeat(left) + text + " ".repeat(right);
}

function priority_get_output(result) {

    const { process_data, gantt_chart } = result;
    const lines = [];

    lines.push("");
    lines.push("Priority Scheduling Result");
    lines.push("-".repeat(110));

    lines.push(
        "Process".padEnd(10) +
        "Arrival Time".padEnd(15) +
        "Burst Time".padEnd(15) +
        "Priority".padEnd(12) +
        "Completion Time".padEnd(20) +
        "Turnaround Time".padEnd(20) +
        "Waiting Time".padEnd(15)
    );

    lines.push("-".repeat(110));

    // Display in original order (P1, P2, P3...)
    for (const process of process_data) {
        lines.push(
            String(process["process"]).padEnd(10) +
            String(process["arrival_time"]).padEnd(15) +
            String(process["burst_time"]).padEnd(15) +
            String(process["priority"]).padEnd(12) +
            String(process["completion_time"]).padEnd(20) +
            String(process["turnaround_time"]).padEnd(20) +
            String(process["waiting_time"]).padEnd(15)
        );
    }

    lines.push("");
    lines.push("Gantt Chart");
    lines.push("-".repeat(110));

    // Process row
    let border_row = "";
    for (const item of gantt_chart) {
        border_row += "+----------";
    }
    border_row += "+";
    lines.push(border_row);

    let name_row = "";
    for (const item of gantt_chart) {
        name_row += "|" + priority_center(item["process"], 10);
    }
    name_row += "|";
    lines.push(name_row);

    lines.push(border_row);

    // Time row
    let time_row = String(gantt_chart[0]["start"]).padEnd(11);

    for (const item of gantt_chart) {
        time_row += String(item["end"]).padEnd(11);
    }
    lines.push(time_row);

    lines.push("-".repeat(110));
    lines.push(`Average Turnaround Time: ${result.average_turnaround.toFixed(2)}ms`);
    lines.push(`Average Waiting Time: ${result.average_waiting.toFixed(2)}ms`);
    lines.push(`CPU Utilization: ${result.cpu_utilization.toFixed(2)}%`);

    return lines.join("\n");
}
