        // --- البيانات الأساسية ---
        const teamDepartments = [
            "Presentations & Reporting", "Pitching & Communication", "Media & Marketing",
            "Law & Relations", "Finance & Accounting", "HR & Logistics", "Leading", "Devs & Engineering", "UI/UX"
        ];
        
        let projectStartDate = localStorage.getItem('douroob_start_date') || '2026-04';
        document.getElementById('project-start-date').value = projectStartDate;
        
        let dynamicMonths = [];
        let activeFilter = 'All';

        const initialTasks = [
            { 
                id: 1, name: "التأسيس وفهم الفكرة (Understand Idea)", phase: "المرحلة 1", start: 0, width: 10, progress: 100, assignee: "Leading",
                subTasks: [
                    { id: 101, name: "تحديد ماهية التطبيق والمشكلة التي يحلها", assignee: "Leading", start: 0, width: 4, progress: 100, dependsOn: null },
                    { id: 102, name: "تحديد الجمهور المستهدف", assignee: "Law & Relations", start: 4, width: 3, progress: 100, dependsOn: 101 },
                    { id: 103, name: "صياغة البطاقة التقنية", assignee: "Presentations & Reporting", start: 7, width: 3, progress: 100, dependsOn: 102 }
                ]
            },
            { 
                id: 2, name: "التوطين والتخطيط المبدئي (Basic Sketching)", phase: "المرحلة 2", start: 10, width: 15, progress: 60, assignee: "Media & Marketing",
                subTasks: [
                    { id: 201, name: "تهيئة المقر والجانب القانوني للنادي", assignee: "HR & Logistics", start: 10, width: 5, progress: 100, dependsOn: 103 },
                    { id: 202, name: "رسم شاشات التطبيق مبدئياً (ورق/رقمي)", assignee: "UI/UX", start: 15, width: 5, progress: 60, dependsOn: 201 },
                    { id: 203, name: "تخطيط مسار المستخدم الأساسي (User flow)", assignee: "Pitching & Communication", start: 20, width: 5, progress: 20, dependsOn: 202 }
                ]
            },
            { 
                id: 3, name: "تصميم واجهات المستخدم (Simple UI Design)", phase: "المرحلة 3", start: 25, width: 15, progress: 0, assignee: "UI/UX",
                subTasks: [
                    { id: 301, name: "تصميم الشاشات الأساسية عبر Figma", assignee: "UI/UX", start: 25, width: 5, progress: 0, dependsOn: 203 },
                    { id: 302, name: "اختيار الألوان والخطوط البسيطة", assignee: "UI/UX", start: 30, width: 5, progress: 0, dependsOn: 301 },
                    { id: 303, name: "تحويل المخططات إلى نسخة بصرية نظيفة", assignee: "UI/UX", start: 35, width: 5, progress: 0, dependsOn: 302 }
                ]
            },
            {
                id: 4, name: "التسويق وصناعة المحتوى (Marketing & Content)", phase: "مستمرة", start: 25, width: 75, progress: 5, assignee: "Media & Marketing",
                subTasks: [
                    { id: 401, name: "نشر استبيانات لمعرفة احتياجات الجمهور مبكراً", assignee: "Media & Marketing", start: 25, width: 15, progress: 10, dependsOn: null },
                    { id: 402, name: "توليد محتوى مستمر (منشورات، فيديوهات، Reels)", assignee: "Media & Marketing", start: 30, width: 70, progress: 0, dependsOn: 401 },
                    { id: 403, name: "نشر الفكرة داخل المجتمع وجمع الآراء بصفة دائمة", assignee: "Presentations & Reporting", start: 40, width: 60, progress: 0, dependsOn: null }
                ]
            },
            { 
                id: 5, name: "برمجة الواجهات الأمامية (Frontend)", phase: "المرحلة 4", start: 40, width: 20, progress: 0, assignee: "Devs & Engineering",
                subTasks: [
                    { id: 501, name: "بناء الشاشات الرئيسية", assignee: "Devs & Engineering", start: 40, width: 7, progress: 0, dependsOn: 303 },
                    { id: 502, name: "إنشاء نظام التنقل بين الصفحات", assignee: "Devs & Engineering", start: 47, width: 7, progress: 0, dependsOn: 501 },
                    { id: 503, name: "جعل واجهة التطبيق تفاعلية وعملية", assignee: "Devs & Engineering", start: 54, width: 6, progress: 0, dependsOn: 502 }
                ]
            },
            { 
                id: 6, name: "إدارة البيانات الأساسية (Data Handling)", phase: "المرحلة 5", start: 60, width: 15, progress: 0, assignee: "Devs & Engineering",
                subTasks: [
                    { id: 601, name: "إضافة منطق حفظ البيانات", assignee: "Devs & Engineering", start: 60, width: 5, progress: 0, dependsOn: 503 },
                    { id: 602, name: "برمجة نظام تسجيل الدخول أو الإدخال", assignee: "Devs & Engineering", start: 65, width: 5, progress: 0, dependsOn: 601 },
                    { id: 603, name: "ربط تدفق البيانات الأساسي", assignee: "Devs & Engineering", start: 70, width: 5, progress: 0, dependsOn: 602 }
                ]
            },
            { 
                id: 7, name: "التشغيل والاختبار (Testing & Fixing)", phase: "المرحلة 6", start: 75, width: 12, progress: 0, assignee: "HR & Logistics",
                subTasks: [
                    { id: 701, name: "إعداد شبكة LAN واختبار الشاشات", assignee: "HR & Logistics", start: 75, width: 4, progress: 0, dependsOn: 603 },
                    { id: 702, name: "إصلاح الأخطاء البرمجية (Fix bugs)", assignee: "Devs & Engineering", start: 79, width: 4, progress: 0, dependsOn: 701 },
                    { id: 703, name: "تحسين تجربة المستخدم الأساسية", assignee: "UI/UX", start: 83, width: 4, progress: 0, dependsOn: 702 }
                ]
            },
            { 
                id: 8, name: "الإطلاق والعرض التقديمي (Presentation)", phase: "المرحلة 7", start: 87, width: 13, progress: 0, assignee: "Presentations & Reporting",
                subTasks: [
                    { id: 801, name: "نقل النظام سحابياً وتفعيل الحسابات الرسمية", assignee: "Devs & Engineering", start: 87, width: 5, progress: 0, dependsOn: 703 },
                    { id: 802, name: "شرح الفكرة وعرض التطبيق الفعلي", assignee: "Pitching & Communication", start: 92, width: 4, progress: 0, dependsOn: 801 },
                    { id: 803, name: "تقديم المشروع النهائي المنجز", assignee: "Presentations & Reporting", start: 96, width: 4, progress: 0, dependsOn: 802 }
                ]
            }
        ];

        // الحالة
        let tasks = JSON.parse(localStorage.getItem('douroob_gantt_v9')) || initialTasks;
        let isEditMode = false;
        let expandedTasks = tasks.map(t => t.id); 
        let editingTask = null;

        // التهيئة الأولية
        document.addEventListener('DOMContentLoaded', () => {
            initFilterDropdown();
            updateDynamicTimeline();
        });

        // 1. توليد الأشهر الديناميكية
        function updateDynamicTimeline() {
            projectStartDate = document.getElementById('project-start-date').value;
            localStorage.setItem('douroob_start_date', projectStartDate);
            
            const date = new Date(projectStartDate + '-01');
            dynamicMonths = [];
            const arabicMonths = ['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
            
            for(let i=0; i<7; i++) {
                const m = date.getMonth();
                const y = date.getFullYear().toString().substr(-2);
                dynamicMonths.push(`${arabicMonths[m]} ${y}`);
                date.setMonth(date.getMonth() + 1);
            }
            
            renderHeaders();
            renderChart();
        }

        function renderHeaders() {
            document.getElementById('months-header').innerHTML = dynamicMonths.map(m => `<div class="flex-1 font-bold text-[#1E5A68] text-sm">${m}</div>`).join('');
            document.getElementById('grid-lines').innerHTML = dynamicMonths.map(() => `<div class="flex-1 border-r border-dashed border-[#1E5A68]"></div>`).join('');
        }

        // 2. نظام الفلترة
        function initFilterDropdown() {
            const select = document.getElementById('department-filter');
            teamDepartments.forEach(dept => {
                select.innerHTML += `<option value="${dept}">${dept}</option>`;
            });
        }
        function applyFilter() {
            activeFilter = document.getElementById('department-filter').value;
            renderChart();
        }

        // 3. تحديث الإحصائيات (Dashboard)
        function updateDashboard() {
            let totalSub = 0, completed = 0, inProgress = 0, globalProgressSum = 0;
            
            tasks.forEach(t => {
                if(t.subTasks) {
                    t.subTasks.forEach(st => {
                        totalSub++;
                        globalProgressSum += st.progress;
                        if(st.progress === 100) completed++;
                        else if(st.progress > 0) inProgress++;
                    });
                }
            });

            const overall = totalSub === 0 ? 0 : Math.round(globalProgressSum / totalSub);
            
            document.getElementById('dash-total-tasks').innerText = totalSub;
            document.getElementById('dash-completed').innerText = completed;
            document.getElementById('dash-in-progress').innerText = inProgress;
            document.getElementById('dash-total-progress').innerText = overall + '%';
        }

        // 4. رسم المخطط مع السحب والإفلات
        function renderChart() {
            const container = document.getElementById('tasks-list');
            let html = '';

            tasks.forEach(task => {
                // تطبيق الفلترة
                const filteredSubs = activeFilter === 'All' ? task.subTasks : task.subTasks.filter(s => s.assignee === activeFilter);
                if (activeFilter !== 'All' && filteredSubs.length === 0) return; // إخفاء المهمة الرئيسية إذا لم تكن تحتوي على مهام للقسم المفلتر

                // حساب بداية وطول المهمة الرئيسية تلقائياً بناءً على الفرعيات
                if(task.subTasks && task.subTasks.length > 0) {
                    task.start = Math.min(...task.subTasks.map(s => s.start));
                    const maxEnd = Math.max(...task.subTasks.map(s => s.start + s.width));
                    task.width = maxEnd - task.start;
                    const avgProg = task.subTasks.reduce((acc, s) => acc + s.progress, 0) / task.subTasks.length;
                    task.progress = Math.round(avgProg);
                }

                const style = getTaskStyles(task.progress);
                const isExpanded = expandedTasks.includes(task.id);

                const editBtns = isEditMode ? `
                    <button onclick="openEditModal(${task.id})" class="p-1 bg-blue-100 text-blue-700 rounded"><i data-lucide="edit" class="w-3 h-3"></i></button>
                    <button onclick="deleteTask(${task.id})" class="p-1 bg-red-100 text-red-600 rounded"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
                ` : '';

                html += `
                <div class="flex flex-col gap-2 border-b border-gray-100 pb-2 task-row" data-id="${task.id}">
                    <div class="flex items-center group relative z-10">
                        <div class="w-2/5 shrink-0 pr-4 pl-4 flex items-center gap-2">
                            <button onclick="toggleExpand(${task.id})" class="text-gray-400 hover:text-[#133F4A]"><i data-lucide="${isExpanded?'chevron-up':'chevron-down'}" class="w-5 h-5"></i></button>
                            <div class="flex-1 pr-2">
                                <div class="flex justify-between items-center mb-1">
                                    <div class="flex gap-2">
                                        <span class="text-[10px] font-bold text-[#D4A15C] bg-[#D4A15C]/10 px-2 py-0.5 rounded-full">${task.phase}</span>
                                        <span class="text-[10px] font-bold text-gray-500">${task.progress}%</span>
                                    </div>
                                    <div class="flex gap-1 z-30">${editBtns}</div>
                                </div>
                                <div class="text-sm font-bold text-[#133F4A] leading-tight">${task.name}</div>
                            </div>
                        </div>

                        <div class="w-3/5 relative h-8 bg-gray-100 rounded-full border border-gray-200">
                            <div class="absolute top-0 bottom-0 h-full rounded-full transition-all duration-300 ${style.color}"
                                 style="right: ${task.start}%; width: ${task.width}%;">
                                <div class="absolute top-0 right-0 bottom-0 bg-black/20" style="width: ${task.progress}%"></div>
                                <span class="absolute inset-0 flex items-center justify-start px-3 text-white text-[11px] font-bold whitespace-nowrap z-10 pointer-events-none overflow-hidden">
                                    <i data-lucide="${style.icon}" class="w-3.5 h-3.5 ml-1.5 shrink-0"></i> 
                                    <span class="truncate">${style.status}</span>
                                </span>
                            </div>
                        </div>
                    </div>
                `;

                if (isExpanded && filteredSubs) {
                    html += `<div class="flex flex-col gap-2 mt-1 mb-2">`;
                    filteredSubs.forEach(sub => {
                        const subStyle = getTaskStyles(sub.progress);
                        // إضافة مقابض السحب إذا كنا في وضع التعديل
                        const dragClass = isEditMode ? 'draggable-bar' : '';
                        const handles = isEditMode ? `
                            <div class="resize-handle right" onmousedown="startResize(event, ${task.id}, ${sub.id}, 'start')"></div>
                            <div class="resize-handle left" onmousedown="startResize(event, ${task.id}, ${sub.id}, 'end')"></div>
                        ` : '';

                        html += `
                            <div class="flex items-center relative opacity-90 subtask-row">
                                <div class="w-2/5 shrink-0 pr-12 pl-4 flex items-center gap-2">
                                    <i data-lucide="corner-down-left" class="w-3.5 h-3.5 text-gray-400 rotate-180 scale-y-[-1]"></i>
                                    <div class="flex-1">
                                        <div class="text-xs font-bold text-gray-700 leading-tight mb-0.5">${sub.name}</div>
                                        <div class="text-[10px] text-gray-500 flex items-center gap-1"><i data-lucide="users" class="w-2.5 h-2.5"></i> ${sub.assignee}</div>
                                    </div>
                                </div>
                                
                                <div class="w-3/5 relative h-5 bg-gray-100 rounded-full border border-gray-200 bar-container" id="container-${sub.id}">
                                    <div id="bar-${sub.id}" class="absolute top-0 bottom-0 h-full rounded-full shadow-sm ${subStyle.color} ${dragClass} z-20"
                                         style="right: ${sub.start}%; width: ${sub.width}%;"
                                         onmousedown="${isEditMode ? `startDrag(event, ${task.id}, ${sub.id})` : ''}">
                                        ${handles}
                                        <div class="absolute top-0 right-0 bottom-0 bg-black/20 pointer-events-none" style="width: ${sub.progress}%"></div>
                                        <span class="absolute inset-0 flex items-center justify-end px-2 text-white text-[9px] font-bold z-10 pointer-events-none">
                                            ${sub.progress}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        `;
                    });
                    html += `</div>`;
                }
                html += `</div>`;
            });

            container.innerHTML = html;
            lucide.createIcons();
            updateDashboard();
            
            // رسم خطوط الاعتمادية بعد بناء الـ DOM
            setTimeout(drawDependencies, 100); 
        }

        function getTaskStyles(progress) {
            if (progress === 100) return { color: "bg-[#133F4A]", icon: "check-circle", status: "مكتمل" };
            if (progress > 0) return { color: "bg-[#D4A15C]", icon: "clock", status: "قيد التنفيذ" };
            return { color: "bg-[#1E5A68]", icon: "calendar", status: "مخطط" };
        }

        // --- 5. رسم خطوط الاعتمادية (SVG Dependencies) ---
        function drawDependencies() {
            const svg = document.getElementById('svg-canvas');
            svg.innerHTML = ''; // مسح القديم
            
            // إذا كان الفلتر مفعلاً، نخفي الخطوط لتجنب الفوضى
            if(activeFilter !== 'All') return;

            const containerRect = svg.parentElement.getBoundingClientRect();

            tasks.forEach(task => {
                if(task.subTasks && expandedTasks.includes(task.id)) {
                    task.subTasks.forEach(sub => {
                        if(sub.dependsOn) {
                            const sourceBar = document.getElementById(`bar-${sub.dependsOn}`);
                            const targetBar = document.getElementById(`bar-${sub.id}`);
                            
                            if(sourceBar && targetBar) {
                                const sRect = sourceBar.getBoundingClientRect();
                                const tRect = targetBar.getBoundingClientRect();

                                // نقطة خروج الخط من منتصف يسار المهمة السابقة (اليسار لأننا في RTL)
                                const startX = sRect.left - containerRect.left;
                                const startY = sRect.top - containerRect.top + (sRect.height / 2);
                                
                                // نقطة دخول الخط من منتصف يمين المهمة الحالية
                                const endX = tRect.right - containerRect.left;
                                const endY = tRect.top - containerRect.top + (tRect.height / 2);

                                // رسم منحنى بزييه (Bezier Curve) سلس
                                const curveX = Math.abs(endX - startX) * 0.5;
                                const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
                                path.setAttribute("d", `M ${startX} ${startY} C ${startX - curveX} ${startY}, ${endX + curveX} ${endY}, ${endX} ${endY}`);
                                path.setAttribute("class", "dependency-line");
                                svg.appendChild(path);
                            }
                        }
                    });
                }
            });
        }
        window.addEventListener('resize', drawDependencies);

        // --- 6. منطق السحب والإفلات (Drag & Drop) ---
        let isDragging = false;
        let isResizing = false;
        let activeDragData = null;

        function startDrag(e, taskId, subId) {
            if(e.target.classList.contains('resize-handle')) return; // تجاهل إذا ضغط على حافة التكبير
            isDragging = true;
            setupDragEnv(e, taskId, subId);
        }

        function startResize(e, taskId, subId, type) {
            isResizing = true;
            setupDragEnv(e, taskId, subId, type);
        }

        function setupDragEnv(e, taskId, subId, resizeType = null) {
            e.preventDefault();
            const task = tasks.find(t => t.id === taskId);
            const sub = task.subTasks.find(s => s.id === subId);
            const container = document.getElementById(`container-${subId}`);
            
            activeDragData = {
                task, sub, containerWidth: container.offsetWidth,
                startX: e.clientX, initStart: sub.start, initWidth: sub.width, resizeType
            };

            document.addEventListener('mousemove', onDragMove);
            document.addEventListener('mouseup', onDragEnd);
        }

        function onDragMove(e) {
            if(!isDragging && !isResizing) return;
            
            // حساب الإزاحة كنسبة مئوية من الحاوية الكلية (انتبه للـ RTL: الإزاحة لليسار تزيد النسبة)
            const deltaX = e.clientX - activeDragData.startX;
            const deltaPercent = (deltaX / activeDragData.containerWidth) * 100;
            
            // في اللغة العربية RTL، الاتجاهات معكوسة
            if (isDragging) {
                let newStart = activeDragData.initStart - deltaPercent;
                // حدود: لا يخرج عن 0 ولا يتجاوز (100 - العرض)
                if(newStart < 0) newStart = 0;
                if(newStart + activeDragData.sub.width > 100) newStart = 100 - activeDragData.sub.width;
                activeDragData.sub.start = newStart;
            } 
            else if (isResizing) {
                if (activeDragData.resizeType === 'end') {
                    // سحب الحافة اليسرى (زيادة العرض)
                    let newWidth = activeDragData.initWidth - deltaPercent;
                    if(newWidth < 1) newWidth = 1;
                    if(activeDragData.sub.start + newWidth > 100) newWidth = 100 - activeDragData.sub.start;
                    activeDragData.sub.width = newWidth;
                } else if (activeDragData.resizeType === 'start') {
                    // سحب الحافة اليمنى (تغيير نقطة البداية والعرض معاً)
                    let newStart = activeDragData.initStart - deltaPercent;
                    let newWidth = activeDragData.initWidth + deltaPercent;
                    if(newStart < 0) { newStart = 0; newWidth = activeDragData.initWidth + activeDragData.initStart; }
                    if(newWidth < 1) { newWidth = 1; newStart = activeDragData.initStart + activeDragData.initWidth - 1; }
                    activeDragData.sub.start = newStart;
                    activeDragData.sub.width = newWidth;
                }
            }
            
            // تحديث الـ DOM مباشرة لسرعة الاستجابة
            const bar = document.getElementById(`bar-${activeDragData.sub.id}`);
            bar.style.right = `${activeDragData.sub.start}%`;
            bar.style.width = `${activeDragData.sub.width}%`;
            drawDependencies(); // تحديث الأسهم أثناء السحب
        }

        function onDragEnd() {
            isDragging = false;
            isResizing = false;
            document.removeEventListener('mousemove', onDragMove);
            document.removeEventListener('mouseup', onDragEnd);
            saveToStorage();
            renderChart(); // إعادة رسم لتحديث بيانات المهمة الرئيسية
        }


        // --- منطق النوافذ والأدوات المساعدة ---
        function toggleExpand(id) {
            if (expandedTasks.includes(id)) expandedTasks = expandedTasks.filter(t => t !== id);
            else expandedTasks.push(id);
            renderChart();
        }

        function toggleEditMode() {
            isEditMode = !isEditMode;
            const btn = document.getElementById('toggle-edit-btn');
            const addBtn = document.getElementById('add-task-btn');
            
            if (isEditMode) {
                btn.classList.replace('bg-blue-50', 'bg-red-100');
                btn.classList.replace('text-blue-700', 'text-red-600');
                btn.classList.replace('border-blue-200', 'border-red-200');
                document.getElementById('edit-mode-text').innerText = 'إغلاق وضع التعديل (وحفظ)';
                addBtn.classList.replace('hidden', 'flex');
            } else {
                btn.classList.replace('bg-red-100', 'bg-blue-50');
                btn.classList.replace('text-red-600', 'text-blue-700');
                btn.classList.replace('border-red-200', 'border-blue-200');
                document.getElementById('edit-mode-text').innerText = 'تفعيل وضع التعديل';
                addBtn.classList.replace('flex', 'hidden');
                saveToStorage(); // حفظ التعديلات التي تمت بالسحب
            }
            renderChart();
        }

        function openAddModal() {
            editingTask = { id: null, name: "", phase: "مرحلة جديدة", subTasks: [] };
            document.getElementById('modal-title').innerText = 'إضافة مرحلة جديدة';
            fillModalForm();
            document.getElementById('edit-modal').classList.remove('hidden');
        }

        function openEditModal(id) {
            const task = tasks.find(t => t.id === id);
            editingTask = JSON.parse(JSON.stringify(task)); 
            document.getElementById('modal-title').innerText = 'تعديل المرحلة ومهامها';
            fillModalForm();
            document.getElementById('edit-modal').classList.remove('hidden');
        }

        function closeModal() {
            document.getElementById('edit-modal').classList.add('hidden');
        }

        function fillModalForm() {
            document.getElementById('task-name').value = editingTask.name;
            document.getElementById('task-phase').value = editingTask.phase;
            renderSubTasksForm();
        }

        function renderSubTasksForm() {
            const container = document.getElementById('subtasks-container');
            if (!editingTask.subTasks || editingTask.subTasks.length === 0) {
                container.innerHTML = '<p class="text-sm text-gray-400 py-4">لا توجد مهام فرعية.</p>';
                return;
            }

            // تجميع كل المهام لغرض قائمة "يعتمد على"
            let allSubTasksOptions = '<option value="">لا تعتمد على شيء (مستقلة)</option>';
            tasks.forEach(t => t.subTasks?.forEach(s => {
                allSubTasksOptions += `<option value="${s.id}">${s.name}</option>`;
            }));

            let html = '';
            editingTask.subTasks.forEach((sub, index) => {
                const deptOpts = teamDepartments.map(d => `<option value="${d}" ${sub.assignee === d ? 'selected' : ''}>${d}</option>`).join('');
                
                // تحديد الخيار المرتبط حالياً
                let subDepsOpts = allSubTasksOptions.replace(`value="${sub.dependsOn}"`, `value="${sub.dependsOn}" selected`);

                html += `
                <div class="flex gap-3 bg-white border border-gray-200 p-3 rounded-xl shadow-sm">
                    <div class="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div class="flex flex-col gap-2">
                            <input type="text" placeholder="اسم المهمة الفرعية" required class="w-full border border-gray-200 rounded px-2 py-1 text-xs outline-none focus:border-[#D4A15C]" value="${sub.name}" onchange="updateSubTask(${sub.id}, 'name', this.value)" />
                            <select class="w-full border border-gray-200 rounded px-2 py-1 text-xs outline-none focus:border-[#D4A15C]" onchange="updateSubTask(${sub.id}, 'assignee', this.value)">${deptOpts}</select>
                        </div>
                        <div class="flex flex-col gap-2 justify-center">
                            <div class="flex items-center gap-2">
                                <span class="text-[10px] w-12 text-[#D4A15C] font-bold">تعتمد على:</span>
                                <select class="flex-1 border border-gray-200 rounded px-2 py-1 text-xs outline-none focus:border-[#D4A15C]" onchange="updateSubTask(${sub.id}, 'dependsOn', this.value ? parseInt(this.value) : null)">
                                    ${subDepsOpts}
                                </select>
                            </div>
                            <div class="flex items-center gap-2">
                                <span class="text-[10px] w-12 text-green-600 font-bold">الإنجاز %:</span>
                                <input type="number" min="0" max="100" class="flex-1 border border-gray-200 rounded px-2 py-1 text-xs outline-none" value="${sub.progress}" onchange="updateSubTask(${sub.id}, 'progress', parseInt(this.value))" />
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="removeSubTask(${sub.id})" class="text-red-500 hover:text-red-700"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>`;
            });
            container.innerHTML = html;
            lucide.createIcons();
        }

        function addSubTask() {
            editingTask.subTasks.push({ id: Date.now(), name: "مهمة فرعية جديدة", assignee: teamDepartments[0], start: 0, width: 10, progress: 0, dependsOn: null });
            renderSubTasksForm();
        }

        function updateSubTask(id, field, value) {
            const st = editingTask.subTasks.find(s => s.id === id);
            if (st) st[field] = value;
        }

        function removeSubTask(id) {
            editingTask.subTasks = editingTask.subTasks.filter(st => st.id !== id);
            renderSubTasksForm();
        }

        function handleSaveTask(e) {
            e.preventDefault();
            editingTask.name = document.getElementById('task-name').value;
            editingTask.phase = document.getElementById('task-phase').value;

            if (editingTask.id) {
                const index = tasks.findIndex(t => t.id === editingTask.id);
                tasks[index] = editingTask;
            } else {
                editingTask.id = Date.now();
                tasks.push(editingTask);
                expandedTasks.push(editingTask.id);
            }
            saveToStorage();
            closeModal();
            renderChart();
        }

        function deleteTask(id) {
            if(confirm('هل أنت متأكد من حذف هذه المرحلة؟')) {
                tasks = tasks.filter(t => t.id !== id);
                saveToStorage();
                renderChart();
            }
        }

        // الحفظ والصورة
        function handleExportJSON() { /* نفس الدالة السابقة */ }
        function handleImportJSON(e) { /* نفس الدالة السابقة */ }
        
        function handleDownloadImage() {
            if (!window.html2canvas) return;
            if (isEditMode) toggleEditMode(); // نغلق التعديل لإخفاء الأزرار
            activeFilter = 'All'; // نظهر كل المهام قبل التصوير
            document.getElementById('department-filter').value = 'All';
            renderChart();

            setTimeout(() => {
                html2canvas(document.getElementById('gantt-container'), { scale: 2, backgroundColor: '#F5F7F8', useCORS: true })
                .then(canvas => {
                    const link = document.createElement('a');
                    link.download = 'Douroob_Gantt_Chart.png';
                    link.href = canvas.toDataURL('image/png');
                    link.click();
                });
            }, 500);
        }
    
