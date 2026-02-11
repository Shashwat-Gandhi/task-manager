// ===== BOULDER TASK MANAGER - Main Application =====

class BoulderTaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.completedTasks = this.loadCompleted();
        this.boulderPositions = [];
        this.init();
    }

    // ===== INITIALIZATION =====
    init() {
        this.bindEvents();
        this.renderBoulders();
        this.updateStats();
        this.updateRubblePit();
        this.startRecurringEngine();
        this.startOverdueChecker();
    }

    // ===== STORAGE =====
    loadTasks() {
        try {
            return JSON.parse(localStorage.getItem('boulder_tasks')) || [];
        } catch {
            return [];
        }
    }

    loadCompleted() {
        try {
            return JSON.parse(localStorage.getItem('boulder_completed')) || [];
        } catch {
            return [];
        }
    }

    saveTasks() {
        localStorage.setItem('boulder_tasks', JSON.stringify(this.tasks));
    }

    saveCompleted() {
        localStorage.setItem('boulder_completed', JSON.stringify(this.completedTasks));
    }

    // ===== EVENT BINDING =====
    bindEvents() {
        // Add task button
        document.getElementById('add-task-btn').addEventListener('click', () => this.openAddModal());

        // Modal controls
        document.getElementById('cancel-btn').addEventListener('click', () => this.closeAddModal());
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') this.closeAddModal();
        });

        // Form submit
        document.getElementById('task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createTask();
        });

        // Detail modal
        document.getElementById('close-detail-btn').addEventListener('click', () => this.closeDetailModal());
        document.getElementById('complete-task-btn').addEventListener('click', () => this.completeCurrentTask());
        document.getElementById('detail-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'detail-overlay') this.closeDetailModal();
        });

        // Rubble pit
        document.getElementById('rubble-pit').addEventListener('click', () => this.openRubbleModal());
        document.getElementById('close-rubble-btn').addEventListener('click', () => this.closeRubbleModal());
        document.getElementById('rubble-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'rubble-overlay') this.closeRubbleModal();
        });

        // Keyboard
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAddModal();
                this.closeDetailModal();
                this.closeRubbleModal();
            }
        });
    }

    // ===== TASK CREATION =====
    openAddModal() {
        document.getElementById('modal-overlay').classList.remove('hidden');
        document.getElementById('task-name').focus();
    }

    closeAddModal() {
        document.getElementById('modal-overlay').classList.add('hidden');
        document.getElementById('task-form').reset();
    }

    // Size value system: small=1, medium=2, large=3
    // Combined sizes map to effective display size
    static SIZE_VALUES = { small: 1, medium: 2, large: 3 };

    getSizeValue(priority) {
        return BoulderTaskManager.SIZE_VALUES[priority] || 2;
    }

    // Given a numeric size value, return the effective display size + growth level
    getEffectiveSize(sizeValue) {
        // 1 = small, 2 = medium, 3 = large
        // 4 = large + grown-1, 5 = large + grown-2, etc.
        if (sizeValue <= 1) return { displaySize: 'small', growLevel: 0 };
        if (sizeValue === 2) return { displaySize: 'medium', growLevel: 0 };
        if (sizeValue === 3) return { displaySize: 'large', growLevel: 0 };
        // Beyond large, it stays large but grows visually bigger
        return { displaySize: 'large', growLevel: Math.min(sizeValue - 3, 4) };
    }

    getSizeLabel(sizeValue) {
        if (sizeValue <= 1) return 'Small';
        if (sizeValue === 2) return 'Medium';
        if (sizeValue === 3) return 'Large';
        if (sizeValue <= 5) return 'Huge';
        return 'Massive';
    }

    createTask() {
        const name = document.getElementById('task-name').value.trim();
        const priority = document.getElementById('task-priority').value;
        const recurringDays = parseInt(document.getElementById('task-recurring').value);
        const category = document.getElementById('task-category').value;

        if (!name) return;

        // Check if a visible task with the same name already exists (case-insensitive)
        const normalizedName = name.toLowerCase().trim();
        const existingTask = this.tasks.find(t =>
            !t.hiddenUntil && t.name.toLowerCase().trim() === normalizedName
        );

        if (existingTask) {
            // MERGE: combine sizes into the existing boulder
            const incomingSize = this.getSizeValue(priority);
            existingTask.sizeValue = (existingTask.sizeValue || this.getSizeValue(existingTask.priority)) + incomingSize;
            existingTask.mergeCount = (existingTask.mergeCount || 0) + 1;

            // Update effective display size
            const effective = this.getEffectiveSize(existingTask.sizeValue);
            existingTask.priority = effective.displaySize;

            // Keep the higher recurring frequency if both are recurring
            if (recurringDays > 0 && (existingTask.recurringDays === 0 || recurringDays < existingTask.recurringDays)) {
                existingTask.recurringDays = recurringDays;
            }

            // Reposition since size changed
            existingTask.position = null;

            this.saveTasks();
            this.closeAddModal();
            this.triggerMachineAnimation();

            // Show MERGE on the machine display
            const status = document.getElementById('machine-status');
            status.textContent = 'MERGE!';
            setTimeout(() => { status.textContent = 'IDLE'; }, 2000);

            this.renderBoulders();
            this.updateStats();
            return;
        }

        const task = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            name,
            priority,
            category,
            recurringDays,
            sizeValue: this.getSizeValue(priority),
            createdAt: new Date().toISOString(),
            lastSpawnedAt: new Date().toISOString(),
            mergeCount: 0,
            position: this.findOpenPosition(priority)
        };

        this.tasks.push(task);
        this.saveTasks();
        this.closeAddModal();
        this.triggerMachineAnimation();
        this.renderBoulders();
        this.updateStats();
    }

    // ===== BOULDER POSITIONING =====
    findOpenPosition(size) {
        const fieldEl = document.getElementById('boulder-field');
        const fieldW = fieldEl.offsetWidth || 500;
        const fieldH = fieldEl.offsetHeight || 300;

        const sizeMap = { small: 55, medium: 75, large: 100 };
        const boulderSize = sizeMap[size] || 75;
        const padding = 10;

        // Try to find a non-overlapping position
        for (let attempt = 0; attempt < 50; attempt++) {
            const x = Math.random() * (fieldW - boulderSize - padding * 2) + padding;
            const y = Math.random() * (fieldH - boulderSize - padding * 2) + padding;

            let overlapping = false;
            for (const pos of this.boulderPositions) {
                const dx = x - pos.x;
                const dy = y - pos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < (boulderSize + pos.size) / 2 + padding) {
                    overlapping = true;
                    break;
                }
            }

            if (!overlapping) {
                this.boulderPositions.push({ x, y, size: boulderSize });
                return { x, y };
            }
        }

        // Fallback: just place it somewhere
        const x = Math.random() * (fieldW - boulderSize);
        const y = Math.random() * (fieldH - boulderSize);
        this.boulderPositions.push({ x, y, size: boulderSize });
        return { x, y };
    }

    // ===== BOULDER RENDERING =====
    renderBoulders() {
        const field = document.getElementById('boulder-field');
        field.innerHTML = '';
        this.boulderPositions = [];

        this.tasks.forEach((task) => {
            // Ensure sizeValue exists (migration for old tasks)
            if (!task.sizeValue) {
                task.sizeValue = this.getSizeValue(task.priority);
            }
            const effective = this.getEffectiveSize(task.sizeValue);

            if (!task.position) {
                task.position = this.findOpenPosition(effective.displaySize);
            } else {
                const sizeMap = { small: 55, medium: 75, large: 100 };
                this.boulderPositions.push({
                    x: task.position.x,
                    y: task.position.y,
                    size: sizeMap[effective.displaySize] || 75
                });
            }

            const boulder = document.createElement('div');
            const growClass = effective.growLevel > 0 ? ` grown-${effective.growLevel}` : '';
            const overdueClass = this.isOverdue(task) ? ' overdue' : '';
            boulder.className = `boulder ${effective.displaySize} cat-${task.category}${growClass}${overdueClass}`;
            boulder.style.left = `${task.position.x}px`;
            boulder.style.top = `${task.position.y}px`;
            boulder.dataset.taskId = task.id;

            // Random slight rotation for natural look
            const rotation = (Math.random() - 0.5) * 10;
            boulder.style.transform = `rotate(${rotation}deg)`;

            boulder.innerHTML = `
                <div class="boulder-shape">
                    <span class="boulder-text">${this.truncate(task.name, 20)}</span>
                </div>
                <div class="boulder-shadow"></div>
            `;

            boulder.addEventListener('click', () => this.openTaskDetail(task.id));
            field.appendChild(boulder);
        });

        this.saveTasks();
    }

    truncate(str, len) {
        return str.length > len ? str.substring(0, len) + '…' : str;
    }

    isOverdue(task) {
        if (task.recurringDays <= 0) return false;
        const lastSpawned = new Date(task.lastSpawnedAt);
        const now = new Date();
        const daysSince = (now - lastSpawned) / (1000 * 60 * 60 * 24);
        return daysSince > task.recurringDays * 2;
    }

    // ===== TASK DETAIL =====
    openTaskDetail(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        this.currentDetailTaskId = taskId;

        document.getElementById('detail-title').textContent = `🪨 ${task.name}`;

        const categoryEmojis = {
            general: '🏔️', health: '💪', work: '💼',
            home: '🏠', learning: '📚', social: '👥'
        };

        const created = new Date(task.createdAt).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric'
        });

        const recurText = task.recurringDays > 0
            ? `Every ${task.recurringDays} day${task.recurringDays > 1 ? 's' : ''}`
            : 'One-time task';

        const sizeValue = task.sizeValue || this.getSizeValue(task.priority);
        const sizeLabel = this.getSizeLabel(sizeValue);

        const mergeText = task.mergeCount > 0
            ? `<p>🔄 Merged: <span>${task.mergeCount} time${task.mergeCount > 1 ? 's' : ''} (combined size: ${sizeValue})</span></p>`
            : '';

        document.getElementById('detail-info').innerHTML = `
            <p>📁 Category: <span>${categoryEmojis[task.category] || ''} ${task.category}</span></p>
            <p>📏 Size: <span>${sizeLabel} (weight: ${sizeValue})</span></p>
            <p>🔁 Recurring: <span>${recurText}</span></p>
            <p>📅 Created: <span>${created}</span></p>
            ${mergeText}
        `;

        document.getElementById('detail-overlay').classList.remove('hidden');
    }

    closeDetailModal() {
        document.getElementById('detail-overlay').classList.add('hidden');
        this.currentDetailTaskId = null;
    }

    // ===== TASK COMPLETION =====
    completeCurrentTask() {
        const taskId = this.currentDetailTaskId;
        if (!taskId) return;

        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        // Animate boulder crushing
        const boulderEl = document.querySelector(`.boulder[data-task-id="${taskId}"]`);
        if (boulderEl) {
            this.spawnParticles(boulderEl);
            boulderEl.classList.add('crushing');
        }

        this.closeDetailModal();

        // After animation, remove & record
        setTimeout(() => {
            // Add to completed
            this.completedTasks.unshift({
                name: task.name,
                category: task.category,
                priority: task.priority,
                sizeValue: task.sizeValue || this.getSizeValue(task.priority),
                completedAt: new Date().toISOString(),
                createdAt: task.createdAt,
                mergeCount: task.mergeCount,
                wasRecurring: task.recurringDays > 0
            });
            this.saveCompleted();

            // If recurring, reset instead of remove
            if (task.recurringDays > 0) {
                task.mergeCount = 0;
                task.lastSpawnedAt = new Date().toISOString();
                task.position = null; // Reposition next render
                // The recurring engine will re-spit it after the interval
                // For now, hide it until next spawn
                this.tasks = this.tasks.filter(t => t.id !== taskId);
                // Re-add as a "pending" recurring task
                const newTask = {
                    ...task,
                    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
                    createdAt: new Date().toISOString(),
                    lastSpawnedAt: new Date().toISOString(),
                    mergeCount: 0,
                    sizeValue: this.getSizeValue(task.priority),
                    position: null,
                    hiddenUntil: new Date(Date.now() + task.recurringDays * 24 * 60 * 60 * 1000).toISOString()
                };
                this.tasks.push(newTask);
            } else {
                this.tasks = this.tasks.filter(t => t.id !== taskId);
            }

            this.saveTasks();
            this.renderBoulders();
            this.updateStats();
            this.updateRubblePit();
        }, 1200);
    }

    // ===== PARTICLES =====
    spawnParticles(element) {
        const rect = element.getBoundingClientRect();
        const colors = ['#78909c', '#90a4ae', '#b0bec5', '#8d6e63', '#a1887f'];

        for (let i = 0; i < 12; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            const size = Math.random() * 8 + 4;
            particle.style.width = `${size}px`;
            particle.style.height = `${size}px`;
            particle.style.background = colors[Math.floor(Math.random() * colors.length)];
            particle.style.left = `${rect.left + rect.width / 2}px`;
            particle.style.top = `${rect.top + rect.height / 2}px`;
            particle.style.setProperty('--tx', `${(Math.random() - 0.5) * 150}px`);
            particle.style.setProperty('--ty', `${(Math.random() - 0.5) * 150}px`);

            document.body.appendChild(particle);
            setTimeout(() => particle.remove(), 800);
        }
    }

    // ===== MACHINE ANIMATION =====
    triggerMachineAnimation() {
        const machine = document.getElementById('machine');
        const status = document.getElementById('machine-status');
        machine.classList.add('spitting');
        status.textContent = 'SPITTING!';

        setTimeout(() => {
            machine.classList.remove('spitting');
            status.textContent = 'IDLE';
        }, 1500);
    }

    // ===== RECURRING ENGINE =====
    startRecurringEngine() {
        // Check every minute for recurring tasks
        this.checkRecurring();
        setInterval(() => this.checkRecurring(), 60 * 1000);
    }

    checkRecurring() {
        const now = new Date();
        let changed = false;

        this.tasks.forEach(task => {
            if (task.recurringDays <= 0) return;

            // If hidden (just completed), check if it should reappear
            if (task.hiddenUntil) {
                const unhideTime = new Date(task.hiddenUntil);
                if (now >= unhideTime) {
                    delete task.hiddenUntil;
                    task.position = null;
                    changed = true;
                    this.triggerMachineAnimation();
                }
                return;
            }

            // Check if it's time to "merge" - task still exists and interval passed
            const lastSpawned = new Date(task.lastSpawnedAt);
            const daysSinceSpawn = (now - lastSpawned) / (1000 * 60 * 60 * 24);

            if (daysSinceSpawn >= task.recurringDays) {
                // Boulder grows - it merges with itself
                task.mergeCount = (task.mergeCount || 0) + 1;
                // Increase sizeValue by 1 for each recurring merge
                task.sizeValue = (task.sizeValue || this.getSizeValue(task.priority)) + 1;
                const effective = this.getEffectiveSize(task.sizeValue);
                task.priority = effective.displaySize;
                task.lastSpawnedAt = now.toISOString();
                task.position = null; // Reposition since size changed
                changed = true;
                this.triggerMachineAnimation();

                // Update machine status
                const status = document.getElementById('machine-status');
                status.textContent = 'MERGE!';
                setTimeout(() => { status.textContent = 'IDLE'; }, 2000);
            }
        });

        if (changed) {
            this.saveTasks();
            this.renderBoulders();
            this.updateStats();
        }
    }

    startOverdueChecker() {
        // Re-render every 5 minutes to update overdue status
        setInterval(() => this.renderBoulders(), 5 * 60 * 1000);
    }

    // ===== STATS =====
    updateStats() {
        const visibleTasks = this.tasks.filter(t => !t.hiddenUntil);
        document.getElementById('active-count').textContent = `${visibleTasks.length} Active`;
        document.getElementById('completed-count').textContent = `${this.completedTasks.length} Crushed`;
    }

    // ===== RUBBLE PIT =====
    updateRubblePit() {
        const rubbleRocks = document.getElementById('rubble-rocks');
        rubbleRocks.innerHTML = '';

        const displayCount = Math.min(this.completedTasks.length, 15);
        const colors = ['#78909c', '#8d6e63', '#90a4ae', '#a1887f', '#b0bec5', '#6d4c41'];

        for (let i = 0; i < displayCount; i++) {
            const piece = document.createElement('div');
            piece.className = 'rubble-piece';
            const size = Math.random() * 10 + 5;
            piece.style.width = `${size}px`;
            piece.style.height = `${size}px`;
            piece.style.background = colors[Math.floor(Math.random() * colors.length)];
            piece.style.left = `${Math.random() * 70}px`;
            piece.style.top = `${Math.random() * 30}px`;
            piece.style.transform = `rotate(${Math.random() * 360}deg)`;
            rubbleRocks.appendChild(piece);
        }
    }

    openRubbleModal() {
        const list = document.getElementById('rubble-list');

        if (this.completedTasks.length === 0) {
            list.innerHTML = `
                <div class="empty-rubble">
                    <div class="emoji">🕳️</div>
                    <p>No crushed boulders yet!</p>
                    <p style="font-size: 11px; margin-top: 5px; color: #555;">Complete tasks to see them here.</p>
                </div>
            `;
        } else {
            list.innerHTML = this.completedTasks.map(task => {
                const completed = new Date(task.completedAt).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                });

                const categoryEmojis = {
                    general: '🏔️', health: '💪', work: '💼',
                    home: '🏠', learning: '📚', social: '👥'
                };

                return `
                    <div class="rubble-item">
                        <div class="rubble-item-info">
                            <h3>${categoryEmojis[task.category] || '🪨'} ${task.name}</h3>
                            <p>Crushed on ${completed}${task.mergeCount > 0 ? ` • Merged ${task.mergeCount}x` : ''}${task.wasRecurring ? ' • 🔁 Recurring' : ''}</p>
                        </div>
                        <div class="rubble-item-badge">${task.sizeValue ? 'wt: ' + task.sizeValue : task.priority}</div>
                    </div>
                `;
            }).join('');
        }

        document.getElementById('rubble-overlay').classList.remove('hidden');
    }

    closeRubbleModal() {
        document.getElementById('rubble-overlay').classList.add('hidden');
    }
}

// ===== Filter hidden tasks from rendering =====
const originalRender = BoulderTaskManager.prototype.renderBoulders;
BoulderTaskManager.prototype.renderBoulders = function () {
    const field = document.getElementById('boulder-field');
    field.innerHTML = '';
    this.boulderPositions = [];

    const visibleTasks = this.tasks.filter(t => !t.hiddenUntil);

    visibleTasks.forEach((task) => {
        // Ensure sizeValue exists (migration for old tasks)
        if (!task.sizeValue) {
            task.sizeValue = this.getSizeValue(task.priority);
        }
        const effective = this.getEffectiveSize(task.sizeValue);

        if (!task.position) {
            task.position = this.findOpenPosition(effective.displaySize);
        } else {
            const sizeMap = { small: 55, medium: 75, large: 100 };
            this.boulderPositions.push({
                x: task.position.x,
                y: task.position.y,
                size: sizeMap[effective.displaySize] || 75
            });
        }

        const boulder = document.createElement('div');
        const growClass = effective.growLevel > 0 ? ` grown-${effective.growLevel}` : '';
        const overdueClass = this.isOverdue(task) ? ' overdue' : '';
        boulder.className = `boulder ${effective.displaySize} cat-${task.category}${growClass}${overdueClass}`;
        boulder.style.left = `${task.position.x}px`;
        boulder.style.top = `${task.position.y}px`;
        boulder.dataset.taskId = task.id;

        const rotation = (Math.random() - 0.5) * 10;
        boulder.style.transform = `rotate(${rotation}deg)`;

        boulder.innerHTML = `
            <div class="boulder-shape">
                <span class="boulder-text">${this.truncate(task.name, 20)}</span>
            </div>
            <div class="boulder-shadow"></div>
        `;

        boulder.addEventListener('click', () => this.openTaskDetail(task.id));
        field.appendChild(boulder);
    });

    this.saveTasks();
};

// ===== START THE APP =====
document.addEventListener('DOMContentLoaded', () => {
    window.boulderApp = new BoulderTaskManager();
});
