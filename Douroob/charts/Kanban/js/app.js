        const initialKanbanTasks = [
            { id: '1', title: 'صياغة البطاقة التقنية للمشروع', dept: 'Leading', status: 'done' },
            { id: '2', title: 'تصميم واجهة المنصة (Dark Glassmorphism)', dept: 'UI/UX', status: 'doing' },
            { id: '3', title: 'تجهيز بيئة التطوير (Localhost)', dept: 'Devs & Engineering', status: 'doing' },
            { id: '4', title: 'كتابة محتوى تعريفي للنشر', dept: 'Media & Marketing', status: 'todo' },
            { id: '5', title: 'التحضير لعرض الـ Pitch', dept: 'Presentations & Reporting', status: 'todo' }
        ];

        let kanbanTasks = JSON.parse(localStorage.getItem('douroob_kanban_v2')) || initialKanbanTasks;
        let isEditMode = false;
        let editingTaskId = null;

        document.addEventListener('DOMContentLoaded', () => {
            renderKanban();
        });

        function saveToStorage() {
            localStorage.setItem('douroob_kanban_v2', JSON.stringify(kanbanTasks));
        }

        function renderKanban() {
            const cols = { todo: '', doing: '', done: '' };
            let counts = { todo: 0, doing: 0, done: 0 };

            kanbanTasks.forEach(task => {
                counts[task.status]++;
                
                let deptColor = "bg-gray-100 text-gray-600";
                if(task.dept.includes('Devs')) deptColor = "bg-blue-100 text-blue-700";
                if(task.dept.includes('UI')) deptColor = "bg-purple-100 text-purple-700";
                if(task.dept.includes('Media')) deptColor = "bg-pink-100 text-pink-700";
                if(task.dept.includes('Leading')) deptColor = "bg-[#D4A15C]/20 text-[#D4A15C]";

                const editBtns = isEditMode ? `
                    <div class="absolute top-2 left-2 flex gap-1 z-20">
                        <button onclick="openEditModal('${task.id}')" class="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 shadow-sm"><i data-lucide="edit" class="w-3.5 h-3.5"></i></button>
                        <button onclick="deleteTask('${task.id}')" class="p-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 shadow-sm"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                ` : '';

                cols[task.status] += `
                    <div id="card-${task.id}" class="task-card bg-white p-4 rounded-xl border ${isEditMode?'border-blue-200 border-dashed':'border-gray-200'} shadow-sm relative group" draggable="true" ondragstart="drag(event)">
                        ${editBtns}
                        <p class="font-bold text-[#133F4A] text-sm pr-2 mb-3 leading-snug mt-${isEditMode?'6':'0'}">${task.title}</p>
                        <div class="flex justify-between items-center mt-2">
                            <span class="${deptColor} px-2 py-1 rounded text-[10px] font-extrabold" dir="ltr">${task.dept}</span>
                            <i data-lucide="grip-horizontal" class="w-4 h-4 text-gray-300"></i>
                        </div>
                    </div>
                `;
            });

            document.getElementById('column-todo').innerHTML = cols.todo;
            document.getElementById('column-doing').innerHTML = cols.doing;
            document.getElementById('column-done').innerHTML = cols.done;

            document.getElementById('count-todo').innerText = counts.todo;
            document.getElementById('count-doing').innerText = counts.doing;
            document.getElementById('count-done').innerText = counts.done;
            
            lucide.createIcons();
        }

        // --- وضع التعديل ---
        function toggleEditMode() {
            isEditMode = !isEditMode;
            const btn = document.getElementById('toggle-edit-btn');
            if (isEditMode) {
                btn.classList.replace('bg-blue-50', 'bg-red-100');
                btn.classList.replace('text-blue-700', 'text-red-600');
                btn.classList.replace('border-blue-200', 'border-red-200');
                document.getElementById('edit-mode-text').innerText = 'إغلاق التعديل';
            } else {
                btn.classList.replace('bg-red-100', 'bg-blue-50');
                btn.classList.replace('text-red-600', 'text-blue-700');
                btn.classList.replace('border-red-200', 'border-blue-200');
                document.getElementById('edit-mode-text').innerText = 'تفعيل التعديل';
            }
            renderKanban();
        }

        function openAddModal() {
            editingTaskId = null;
            document.getElementById('modal-title').innerText = 'إضافة مهمة جديدة';
            document.getElementById('task-title').value = '';
            document.getElementById('edit-modal').classList.remove('hidden');
        }

        function openEditModal(id) {
            editingTaskId = id;
            const task = kanbanTasks.find(t => t.id === id);
            document.getElementById('modal-title').innerText = 'تعديل المهمة';
            document.getElementById('task-title').value = task.title;
            document.getElementById('task-dept').value = task.dept;
            document.getElementById('task-status').value = task.status;
            document.getElementById('edit-modal').classList.remove('hidden');
        }

        function closeModal() { document.getElementById('edit-modal').classList.add('hidden'); }
        
        function handleSaveTask(e) {
            e.preventDefault();
            const title = document.getElementById('task-title').value;
            const dept = document.getElementById('task-dept').value;
            const status = document.getElementById('task-status').value;

            if (editingTaskId) {
                const index = kanbanTasks.findIndex(t => t.id === editingTaskId);
                kanbanTasks[index] = { ...kanbanTasks[index], title, dept, status };
            } else {
                kanbanTasks.push({ id: Date.now().toString(), title, dept, status });
            }
            
            saveToStorage();
            closeModal();
            renderKanban();
        }

        function deleteTask(id) {
            if(confirm('متأكد من مسح هذه المهمة؟')) {
                kanbanTasks = kanbanTasks.filter(t => t.id !== id);
                saveToStorage();
                renderKanban();
            }
        }

        // --- Drag and Drop ---
        function allowDrop(ev) {
            ev.preventDefault();
            if(ev.target.classList.contains('kanban-column')) ev.target.classList.add('drag-over');
        }

        function drag(ev) {
            ev.dataTransfer.setData("text", ev.currentTarget.id);
            setTimeout(() => ev.target.classList.add('dragging'), 0);
        }

        function drop(ev, newStatus) {
            ev.preventDefault();
            const data = ev.dataTransfer.getData("text");
            const draggedElement = document.getElementById(data);
            if(!draggedElement) return;

            draggedElement.classList.remove('dragging');
            document.querySelectorAll('.kanban-column').forEach(col => col.classList.remove('drag-over'));

            const taskId = data.split('-')[1];
            const taskIndex = kanbanTasks.findIndex(t => t.id === taskId);
            
            if (taskIndex !== -1 && kanbanTasks[taskIndex].status !== newStatus) {
                kanbanTasks[taskIndex].status = newStatus;
                saveToStorage();
                renderKanban(); 
            }
        }

        document.querySelectorAll('.kanban-column').forEach(col => {
            col.addEventListener('dragleave', (e) => {
                if(e.target === col) col.classList.remove('drag-over');
            });
        });

        // --- التصدير والاستيراد JSON ---
        function handleExportJSON() {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(kanbanTasks));
            const a = document.createElement('a');
            a.href = dataStr;
            a.download = "kanban_data.json";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }

        function handleImportJSON(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(event) {
                try {
                    kanbanTasks = JSON.parse(event.target.result);
                    saveToStorage();
                    renderKanban();
                    alert("تم استيراد البيانات بنجاح!");
                } catch (err) { alert("ملف غير صالح."); }
            };
            reader.readAsText(file);
            e.target.value = null;
        }
    
