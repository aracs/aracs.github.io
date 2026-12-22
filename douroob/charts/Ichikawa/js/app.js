        const initialData = {
            mainProblem: "تشتت الكفاءات الجزائرية وصعوبة بناء فرق عمل محلية مبتكرة وموثوقة.",
            categories: [
                { id: 1, title: "المنصات التقنية", icon: "smartphone", color: "#D4A15C", causes: ["لينكدإن يُعتبر بيئة معقدة ورسمية جداً للشباب والمبتدئين.", "فيسبوك مليء بالمشتتات والضوضاء وغير احترافي."] },
                { id: 2, title: "بيئة العمل", icon: "building-2", color: "#1E5A68", causes: ["نقص مساحات العمل المشتركة (Coworking Spaces).", "عزلة المبدعين وتوزعهم جغرافياً في مناطق مختلفة."] },
                { id: 3, title: "المستخدمون (الشباب)", icon: "users", color: "#D4A15C", causes: ["صعوبة تسويق الذات والمهارات بشكل احترافي.", "الخجل من عرض الأعمال الأولية أو غياب الـ Portfolio."] },
                { id: 4, title: "الفرص والمشاريع", icon: "briefcase", color: "#1E5A68", causes: ["غياب ثقة المستثمرين في المشاريع غير المهيكلة.", "صعوبة بالغة في إيجاد الشريك التقني المناسب."] },
                { id: 5, title: "التوجيه والإرشاد", icon: "compass", color: "#133F4A", causes: ["غياب بيئة حاضنة (Mentorship) للمواهب الصاعدة.", "نقص التوجيه المهني المباشر من الخبراء."] },
                { id: 6, title: "المحتوى الجزائري", icon: "file-text", color: "#1E5A68", causes: ["نقص ملحوظ في المحتوى المهني والتقني الهادف.", "تشتت المعلومات وصعوبة إيجاد مصادر التعلم."] }
            ]
        };

        let diagramData = JSON.parse(localStorage.getItem('douroob_ishikawa_v2')) || initialData;
        let isEditMode = false;
        let editingCategory = null;

        document.addEventListener('DOMContentLoaded', () => {
            renderDiagram();
        });

        function saveToStorage() {
            localStorage.setItem('douroob_ishikawa_v2', JSON.stringify(diagramData));
        }

        function renderDiagram() {
            document.getElementById('main-problem-text').innerText = diagramData.mainProblem;
            
            const container = document.getElementById('diagram-bones');
            let html = '';

            diagramData.categories.forEach((cat, index) => {
                const isRight = index % 2 === 0;
                
                // تحديد الألوان الديناميكية
                const styleRib = `background-color: ${cat.color};`;
                const styleBorder = `border-color: ${cat.color};`;
                const ribClass = isRight ? 'rib-right' : 'rib-left';
                const nodeClass = isRight ? `-left-[calc(2rem+11px)]` : `-right-[calc(2rem+11px)]`;
                
                const editBtns = isEditMode ? `
                    <div class="absolute -top-3 ${isRight ? '-right-3' : '-left-3'} flex gap-1 z-30">
                        <button onclick="openEditModal(${cat.id})" class="p-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 shadow-sm"><i data-lucide="edit" class="w-4 h-4"></i></button>
                        <button onclick="deleteCategory(${cat.id})" class="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 shadow-sm"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </div>
                ` : '';

                const causesHtml = cat.causes.map(cause => `
                    <li class="flex items-start gap-2"><div class="w-2 h-2 rounded-full mt-1.5 shrink-0" style="background-color: ${cat.color}"></div> ${cause}</li>
                `).join('');

                const cardHtml = `
                    <div class="w-[45%] relative ${ribClass}">
                        
                        <div class="absolute ${nodeClass} top-7 w-5 h-5 rounded-full border-4 border-white shadow-md z-20" style="background-color: ${cat.color}"></div>
                        
                        <div class="bone-card bg-white border-${isRight?'r':'l'}-4 rounded-2xl shadow-md p-6 relative z-10" style="border-color: ${cat.color}">
                            ${editBtns}
                            <h4 class="font-bold text-[#133F4A] text-lg mb-3 flex items-center gap-2 border-b border-gray-100 pb-2">
                                <i data-lucide="${cat.icon}" class="w-5 h-5" style="color: ${cat.color}"></i> ${cat.title}
                            </h4>
                            <ul class="space-y-3 text-sm text-gray-700 font-semibold">${causesHtml}</ul>
                        </div>
                    </div>
                `;

                if (isRight) {
                    html += `<div class="flex justify-between items-start w-full">${cardHtml}<div class="w-[45%]"></div></div>`;
                } else {
                    html += `<div class="flex justify-between items-start w-full"><div class="w-[45%]"></div>${cardHtml}</div>`;
                }
            });

            container.innerHTML = html;
            lucide.createIcons();
        }

        // --- وضع التعديل (Edit Mode) ---
        function toggleEditMode() {
            isEditMode = !isEditMode;
            const btn = document.getElementById('toggle-edit-btn');
            const addBtn = document.getElementById('add-category-btn');
            const problemBtn = document.getElementById('edit-problem-btn');
            
            if (isEditMode) {
                btn.classList.replace('bg-blue-50', 'bg-red-100');
                btn.classList.replace('text-blue-700', 'text-red-600');
                btn.classList.replace('border-blue-200', 'border-red-200');
                document.getElementById('edit-mode-text').innerText = 'إغلاق وضع التعديل';
                addBtn.classList.replace('hidden', 'flex');
                problemBtn.classList.remove('hidden');
            } else {
                btn.classList.replace('bg-red-100', 'bg-blue-50');
                btn.classList.replace('text-red-600', 'text-blue-700');
                btn.classList.replace('border-red-200', 'border-blue-200');
                document.getElementById('edit-mode-text').innerText = 'تفعيل وضع التعديل';
                addBtn.classList.replace('flex', 'hidden');
                problemBtn.classList.add('hidden');
            }
            renderDiagram();
        }

        function editMainProblem() {
            const newProb = prompt("اكتب المشكلة الرئيسية الجديدة:", diagramData.mainProblem);
            if(newProb && newProb.trim() !== "") {
                diagramData.mainProblem = newProb;
                saveToStorage();
                renderDiagram();
            }
        }

        function deleteCategory(id) {
            if(confirm("هل أنت متأكد من حذف هذا القسم وأسبابه؟")) {
                diagramData.categories = diagramData.categories.filter(c => c.id !== id);
                saveToStorage();
                renderDiagram();
            }
        }

        // --- النافذة المنبثقة للقسم والأسباب ---
        function openAddModal() {
            editingCategory = { id: null, title: "قسم جديد", icon: "help-circle", color: "#D4A15C", causes: ["سبب جديد 1"] };
            document.getElementById('modal-title').innerText = 'إضافة قسم جديد';
            fillModal();
            document.getElementById('edit-modal').classList.remove('hidden');
        }

        function openEditModal(id) {
            const cat = diagramData.categories.find(c => c.id === id);
            editingCategory = JSON.parse(JSON.stringify(cat)); 
            document.getElementById('modal-title').innerText = 'تعديل القسم';
            fillModal();
            document.getElementById('edit-modal').classList.remove('hidden');
        }

        function fillModal() {
            document.getElementById('cat-title').value = editingCategory.title;
            document.getElementById('cat-color').value = editingCategory.color;
            renderCausesForm();
        }

        function renderCausesForm() {
            const container = document.getElementById('causes-container');
            container.innerHTML = editingCategory.causes.map((cause, idx) => `
                <div class="flex gap-2">
                    <input type="text" value="${cause}" onchange="updateCause(${idx}, this.value)" required class="flex-1 border border-gray-200 rounded px-2 py-1.5 text-sm outline-none focus:border-[#D4A15C]">
                    <button type="button" onclick="removeCause(${idx})" class="p-2 bg-red-50 text-red-500 rounded hover:bg-red-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
            `).join('');
            lucide.createIcons();
        }

        function addCause() {
            editingCategory.causes.push("سبب إضافي");
            renderCausesForm();
        }

        function updateCause(idx, val) { editingCategory.causes[idx] = val; }

        function removeCause(idx) {
            editingCategory.causes.splice(idx, 1);
            renderCausesForm();
        }

        function closeModal() { document.getElementById('edit-modal').classList.add('hidden'); }

        function handleSaveCategory(e) {
            e.preventDefault();
            editingCategory.title = document.getElementById('cat-title').value;
            editingCategory.color = document.getElementById('cat-color').value;
            
            if(editingCategory.id) {
                const index = diagramData.categories.findIndex(c => c.id === editingCategory.id);
                diagramData.categories[index] = editingCategory;
            } else {
                editingCategory.id = Date.now();
                diagramData.categories.push(editingCategory);
            }
            saveToStorage();
            closeModal();
            renderDiagram();
        }

        // --- التصدير والاستيراد ---
        function handleExportJSON() {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(diagramData));
            const a = document.createElement('a');
            a.href = dataStr;
            a.download = "ishikawa_data.json";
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
                    diagramData = JSON.parse(event.target.result);
                    saveToStorage();
                    renderDiagram();
                    alert("تم استيراد البيانات بنجاح!");
                } catch (err) { alert("ملف غير صالح."); }
            };
            reader.readAsText(file);
            e.target.value = null;
        }

        function downloadDiagram() {
            if(isEditMode) toggleEditMode();
            setTimeout(() => {
                html2canvas(document.getElementById('diagram-container'), { scale: 2, backgroundColor: '#F5F7F8', useCORS: true })
                .then(canvas => {
                    const link = document.createElement('a');
                    link.download = 'Ishikawa_Douroob.png';
                    link.href = canvas.toDataURL('image/png');
                    link.click();
                });
            }, 500);
        }
    
