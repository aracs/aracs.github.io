    /* ==========================================================================
       2. CV MODULE (cv.js)
       ========================================================================== */
// ==================== CV MANAGEMENT MODULE ====================

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
}
// ==================== CV MANAGEMENT FUNCTIONS ====================

// Initialize CV in user state if not exists
function initializeUserCV() {
    if (!state.currentUser.cv) {
        state.currentUser.cv = {
            privacy: 'public',
            personalInfo: {
                fullName: state.currentUser.name || '',
                email: state.currentUser.email || '',
                phone: '',
                address: state.currentUser.location || '',
                title: state.currentUser.job || ''
            },
            summary: '',
            workExperience: [],
            education: [],
            skills: state.currentUser.skills || [],
            languages: [],
            certifications: []
        };
        saveData();
    }
}

function openCVEditModal() {
    initializeUserCV();
    const cv = state.currentUser.cv;

    // Fill personal info
    document.getElementById('cv-fullname').value = cv.personalInfo.fullName || '';
    document.getElementById('cv-email').value = cv.personalInfo.email || '';
    document.getElementById('cv-phone').value = cv.personalInfo.phone || '';
    document.getElementById('cv-address').value = cv.personalInfo.address || '';
    document.getElementById('cv-title').value = cv.personalInfo.title || '';
    document.getElementById('cv-summary').value = cv.summary || '';
    document.getElementById('cv-privacy').value = cv.privacy || 'public';

    // Render sections
    renderWorkExperience();
    renderEducation();
    renderCVSkills();
    renderLanguages();
    renderCertifications();

    // Show modal
    document.getElementById('cv-edit-modal').classList.remove('hidden-section');
    updateCVPreview();
    
    // Setup live preview listeners
    setTimeout(() => {
        const textFields = ['cv-fullname', 'cv-email', 'cv-phone', 'cv-address', 'cv-title', 'cv-summary'];
        textFields.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', updateCVPreview);
                el.addEventListener('change', updateCVPreview);
            }
        });
    }, 100);
}



function renderWorkExperience() {
    const container = document.getElementById('cv-work-experience-container');
    const cv = state.currentUser.cv;
    
    if (!cv.workExperience || cv.workExperience.length === 0) {
        container.innerHTML = '<p class="text-slate-500 text-sm text-center py-4">No work experience added yet.</p>';
        return;
    }

    container.innerHTML = cv.workExperience.map((exp, index) => `
        <div class="bg-slate-800/50 rounded-lg p-4 border border-slate-700 relative group">
            <button type="button" onclick="removeWorkExperience(${index})" class="absolute top-2 right-2 text-slate-500 hover:text-red-400 transition opacity-0 group-hover:opacity-100">
                <i class="fa-solid fa-trash"></i>
            </button>
            <div class="grid grid-cols-2 gap-3">
                <div class="col-span-2">
                    <label class="block text-xs font-medium text-dz-muted mb-1">Job Title</label>
                    <input type="text" value="${exp.position || ''}" onchange="updateWorkExperience(${index}, 'position', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Company</label>
                    <input type="text" value="${exp.company || ''}" onchange="updateWorkExperience(${index}, 'company', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Location</label>
                    <input type="text" value="${exp.location || ''}" onchange="updateWorkExperience(${index}, 'location', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Start Date</label>
                    <input type="month" value="${exp.startDate || ''}" onchange="updateWorkExperience(${index}, 'startDate', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">End Date</label>
                    <input type="month" value="${exp.endDate || ''}" onchange="updateWorkExperience(${index}, 'endDate', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                    <label class="flex items-center gap-2 mt-1">
                        <input type="checkbox" onchange="updateWorkExperience(${index}, 'current', this.checked)" ${exp.current ? 'checked' : ''}>
                        <span class="text-xs text-slate-400">Current position</span>
                    </label>
                </div>
                <div class="col-span-2">
                    <label class="block text-xs font-medium text-dz-muted mb-1">Description</label>
                    <textarea rows="3" onchange="updateWorkExperience(${index}, 'description', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">${exp.description || ''}</textarea>
                </div>
            </div>
        </div>
    `).join('');
}

function addWorkExperience() {
    if (!state.currentUser.cv.workExperience) state.currentUser.cv.workExperience = [];
    state.currentUser.cv.workExperience.push({ position: '', company: '', location: '', startDate: '', endDate: '', current: false, description: '' });
    renderWorkExperience();
}

function updateWorkExperience(index, field, value) {
    state.currentUser.cv.workExperience[index][field] = value;
}

function removeWorkExperience(index) {
    state.currentUser.cv.workExperience.splice(index, 1);
    renderWorkExperience();
}

function renderEducation() {
    const container = document.getElementById('cv-education-container');
    const cv = state.currentUser.cv;
    
    if (!cv.education || cv.education.length === 0) {
        container.innerHTML = '<p class="text-slate-500 text-sm text-center py-4">No education added yet.</p>';
        return;
    }

    container.innerHTML = cv.education.map((edu, index) => `
        <div class="bg-slate-800/50 rounded-lg p-4 border border-slate-700 relative group">
            <button type="button" onclick="removeEducation(${index})" class="absolute top-2 right-2 text-slate-500 hover:text-red-400 transition opacity-0 group-hover:opacity-100">
                <i class="fa-solid fa-trash"></i>
            </button>
            <div class="grid grid-cols-2 gap-3">
                <div class="col-span-2">
                    <label class="block text-xs font-medium text-dz-muted mb-1">Degree/Certificate</label>
                    <input type="text" value="${edu.degree || ''}" onchange="updateEducation(${index}, 'degree', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Institution</label>
                    <input type="text" value="${edu.institution || ''}" onchange="updateEducation(${index}, 'institution', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Location</label>
                    <input type="text" value="${edu.location || ''}" onchange="updateEducation(${index}, 'location', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Start Date</label>
                    <input type="month" value="${edu.startDate || ''}" onchange="updateEducation(${index}, 'startDate', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">End Date</label>
                    <input type="month" value="${edu.endDate || ''}" onchange="updateEducation(${index}, 'endDate', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
            </div>
        </div>
    `).join('');
}

function addEducation() {
    if (!state.currentUser.cv.education) state.currentUser.cv.education = [];
    state.currentUser.cv.education.push({ degree: '', institution: '', location: '', startDate: '', endDate: '' });
    renderEducation();
}

function updateEducation(index, field, value) {
    state.currentUser.cv.education[index][field] = value;
}

function removeEducation(index) {
    state.currentUser.cv.education.splice(index, 1);
    renderEducation();
}

function renderCVSkills() {
    const container = document.getElementById('cv-skills-container');
    const cv = state.currentUser.cv;
    
    if (!cv.skills || cv.skills.length === 0) {
        container.innerHTML = '<p class="text-slate-500 text-sm">No skills added yet.</p>';
        return;
    }

    container.innerHTML = cv.skills.map((skill, index) => `
        <span class="inline-flex items-center gap-1 px-3 py-1.5 bg-dz-primary/10 border border-dz-primary/30 rounded-full text-xs text-dz-primary">
            ${skill}
            <button type="button" onclick="removeCVSkill(${index})" class="hover:text-red-400 transition"><i class="fa-solid fa-xmark"></i></button>
        </span>
    `).join('');
}

function addCVSkill() {
    const input = document.getElementById('cv-skill-input');
    const skill = input.value.trim();
    if (!skill) return;
    if (!state.currentUser.cv.skills) state.currentUser.cv.skills = [];
    state.currentUser.cv.skills.push(skill);
    input.value = '';
    renderCVSkills();
}

function removeCVSkill(index) {
    state.currentUser.cv.skills.splice(index, 1);
    renderCVSkills();
}

function renderLanguages() {
    const container = document.getElementById('cv-languages-container');
    const cv = state.currentUser.cv;
    
    if (!cv.languages || cv.languages.length === 0) {
        container.innerHTML = '<p class="text-slate-500 text-sm text-center py-4">No languages added yet.</p>';
        return;
    }

    container.innerHTML = cv.languages.map((lang, index) => `
        <div class="bg-slate-800/50 rounded-lg p-3 border border-slate-700 flex gap-3 items-center relative group">
            <button type="button" onclick="removeLanguage(${index})" class="absolute top-2 right-2 text-slate-500 hover:text-red-400 transition opacity-0 group-hover:opacity-100"><i class="fa-solid fa-trash"></i></button>
            <input type="text" value="${lang.language || ''}" onchange="updateLanguage(${index}, 'language', this.value)" placeholder="Language" class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
            <select onchange="updateLanguage(${index}, 'proficiency', this.value)" class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                <option value="Beginner" ${lang.proficiency === 'Beginner' ? 'selected' : ''}>Beginner</option>
                <option value="Intermediate" ${lang.proficiency === 'Intermediate' ? 'selected' : ''}>Intermediate</option>
                <option value="Advanced" ${lang.proficiency === 'Advanced' ? 'selected' : ''}>Advanced</option>
                <option value="Fluent" ${lang.proficiency === 'Fluent' ? 'selected' : ''}>Fluent</option>
                <option value="Native" ${lang.proficiency === 'Native' ? 'selected' : ''}>Native</option>
            </select>
        </div>
    `).join('');
}

function addLanguage() {
    if (!state.currentUser.cv.languages) state.currentUser.cv.languages = [];
    state.currentUser.cv.languages.push({ language: '', proficiency: 'Beginner' });
    renderLanguages();
}

function updateLanguage(index, field, value) {
    state.currentUser.cv.languages[index][field] = value;
}

function removeLanguage(index) {
    state.currentUser.cv.languages.splice(index, 1);
    renderLanguages();
}

function renderCertifications() {
    const container = document.getElementById('cv-certifications-container');
    const cv = state.currentUser.cv;
    
    if (!cv.certifications || cv.certifications.length === 0) {
        container.innerHTML = '<p class="text-slate-500 text-sm text-center py-4">No certifications added yet.</p>';
        return;
    }

    container.innerHTML = cv.certifications.map((cert, index) => `
        <div class="bg-slate-800/50 rounded-lg p-4 border border-slate-700 relative group">
            <button type="button" onclick="removeCertification(${index})" class="absolute top-2 right-2 text-slate-500 hover:text-red-400 transition opacity-0 group-hover:opacity-100"><i class="fa-solid fa-trash"></i></button>
            <div class="grid grid-cols-2 gap-3">
                <div class="col-span-2">
                    <label class="block text-xs font-medium text-dz-muted mb-1">Certification Name</label>
                    <input type="text" value="${cert.name || ''}" onchange="updateCertification(${index}, 'name', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Issuing Organization</label>
                    <input type="text" value="${cert.organization || ''}" onchange="updateCertification(${index}, 'organization', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-medium text-dz-muted mb-1">Issue Date</label>
                    <input type="month" value="${cert.issueDate || ''}" onchange="updateCertification(${index}, 'issueDate', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-dz-primary focus:outline-none">
                </div>
            </div>
        </div>
    `).join('');
}

function addCertification() {
    if (!state.currentUser.cv.certifications) state.currentUser.cv.certifications = [];
    state.currentUser.cv.certifications.push({ name: '', organization: '', issueDate: '' });
    renderCertifications();
}

function updateCertification(index, field, value) {
    state.currentUser.cv.certifications[index][field] = value;
}

function removeCertification(index) {
    state.currentUser.cv.certifications.splice(index, 1);
    renderCertifications();
}

function updateCVPreview() {
    const container = document.getElementById('cv-preview-container');
    if (!container) return;
    
    // Get current form values
    const cv = {
        personalInfo: {
            fullName: document.getElementById('cv-fullname').value.trim(),
            title: document.getElementById('cv-title').value.trim(),
            email: document.getElementById('cv-email').value.trim(),
            phone: document.getElementById('cv-phone').value.trim(),
            address: document.getElementById('cv-address').value.trim()
        },
        summary: document.getElementById('cv-summary').value.trim(),
        skills: state.currentUser.cv?.skills || [],
        workExperience: state.currentUser.cv?.workExperience || [],
        education: state.currentUser.cv?.education || [],
        languages: state.currentUser.cv?.languages || [],
        certifications: state.currentUser.cv?.certifications || []
    };
    
    // Helper function
    
    
    container.innerHTML = `
        <div class="border-l-4 border-emerald-500 pl-4 mb-6">
            <h1 class="text-2xl font-bold text-slate-900">${cv.personalInfo.fullName || 'Your Name'}</h1>
            <p class="text-emerald-600 font-medium">${cv.personalInfo.title || 'Professional Title'}</p>
            <div class="flex flex-wrap gap-3 mt-2 text-sm text-slate-600">
                ${cv.personalInfo.email ? `<span><i class="fa-solid fa-envelope"></i> ${cv.personalInfo.email}</span>` : ''}
                ${cv.personalInfo.phone ? `<span><i class="fa-solid fa-phone"></i> ${cv.personalInfo.phone}</span>` : ''}
                ${cv.personalInfo.address ? `<span><i class="fa-solid fa-location-dot"></i> ${cv.personalInfo.address}</span>` : ''}
            </div>
        </div>

        ${cv.summary ? `
        <div class="mb-6">
            <h2 class="text-lg font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3">Professional Summary</h2>
            <p class="text-slate-700 leading-relaxed">${cv.summary}</p>
        </div>
        ` : ''}

        ${cv.skills && cv.skills.length > 0 ? `
        <div class="mb-6">
            <h2 class="text-lg font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3">Skills</h2>
            <div class="flex flex-wrap gap-2">
                ${cv.skills.map(skill => `<span class="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm">${skill}</span>`).join('')}
            </div>
        </div>
        ` : ''}

        ${cv.workExperience && cv.workExperience.length > 0 ? `
        <div class="mb-6">
            <h2 class="text-lg font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3">Work Experience</h2>
            ${cv.workExperience.map(exp => `
                <div class="mb-4">
                    <div class="flex justify-between items-start">
                        <div>
                            <h3 class="font-bold text-slate-900">${exp.position || 'Position'}</h3>
                            <p class="text-slate-700">${exp.company || 'Company'}</p>
                        </div>
                        <div class="text-right text-sm text-slate-600">
                            <p>${formatDate(exp.startDate)} - ${exp.current ? 'Present' : formatDate(exp.endDate)}</p>
                        </div>
                    </div>
                    ${exp.description ? `<p class="text-slate-700 mt-2">${exp.description}</p>` : ''}
                </div>
            `).join('')}
        </div>
        ` : ''}

        ${cv.education && cv.education.length > 0 ? `
        <div class="mb-6">
            <h2 class="text-lg font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3">Education</h2>
            ${cv.education.map(edu => `
                <div class="mb-3">
                    <div class="flex justify-between items-start">
                        <div>
                            <h3 class="font-bold text-slate-900">${edu.degree || 'Degree'}</h3>
                            <p class="text-slate-700">${edu.institution || 'Institution'}</p>
                        </div>
                        <div class="text-right text-sm text-slate-600">
                            <p>${formatDate(edu.startDate)} - ${formatDate(edu.endDate)}</p>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
        ` : ''}

        ${cv.languages && cv.languages.length > 0 ? `
        <div class="mb-6">
            <h2 class="text-lg font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3">Languages</h2>
            <div class="grid grid-cols-2 gap-2">
                ${cv.languages.map(lang => `
                    <div class="flex justify-between p-2 bg-slate-50 rounded">
                        <span class="text-slate-700">${lang.language || 'Language'}</span>
                        <span class="text-slate-600 text-sm">${lang.proficiency || 'Level'}</span>
                    </div>
                `).join('')}
            </div>
        </div>
        ` : ''}

        ${cv.certifications && cv.certifications.length > 0 ? `
        <div class="mb-6">
            <h2 class="text-lg font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3">Certifications</h2>
            ${cv.certifications.map(cert => `
                <div class="mb-2">
                    <h3 class="font-bold text-slate-900">${cert.name || 'Certification'}</h3>
                    <p class="text-slate-700 text-sm">${cert.organization || ''} ${cert.issueDate ? '- ' + formatDate(cert.issueDate) : ''}</p>
                </div>
            `).join('')}
        </div>
        ` : ''}

        ${(!cv.summary && (!cv.skills || cv.skills.length === 0) && (!cv.workExperience || cv.workExperience.length === 0) && (!cv.education || cv.education.length === 0)) ? `
            <div class="text-center py-8 text-slate-500">
                <i class="fa-solid fa-file-lines text-3xl mb-2"></i>
                <p class="text-sm">Start filling the form to see your CV preview</p>
            </div>
        ` : ''}
    `;
}

function saveCV() {
    console.log('=== SAVE CV ===');
    
    // Initialize CV if not exists
    if (!state.currentUser.cv) {
        state.currentUser.cv = {
            privacy: 'public',
            personalInfo: {},
            summary: '',
            workExperience: [],
            education: [],
            skills: [],
            languages: [],
            certifications: []
        };
    }

    // Collect personal info from form
    const fullName = document.getElementById('cv-fullname').value.trim();
    const email = document.getElementById('cv-email').value.trim();
    const phone = document.getElementById('cv-phone').value.trim();
    const address = document.getElementById('cv-address').value.trim();
    const title = document.getElementById('cv-title').value.trim();
    const summary = document.getElementById('cv-summary').value.trim();
    const privacy = document.getElementById('cv-privacy').value;
    
    console.log('Form values:', { fullName, email, phone, title, summary });

    state.currentUser.cv.personalInfo.fullName = fullName;
    state.currentUser.cv.personalInfo.email = email;
    state.currentUser.cv.personalInfo.phone = phone;
    state.currentUser.cv.personalInfo.address = address;
    state.currentUser.cv.personalInfo.title = title;
    state.currentUser.cv.summary = summary;
    state.currentUser.cv.privacy = privacy;

    // Make sure arrays exist
    if (!state.currentUser.cv.workExperience) state.currentUser.cv.workExperience = [];
    if (!state.currentUser.cv.education) state.currentUser.cv.education = [];
    if (!state.currentUser.cv.skills) state.currentUser.cv.skills = [];
    if (!state.currentUser.cv.languages) state.currentUser.cv.languages = [];
    if (!state.currentUser.cv.certifications) state.currentUser.cv.certifications = [];

    console.log('CV before save:', state.currentUser.cv);

    // Save to localStorage
    saveData();
    
    console.log('CV after save:', state.currentUser.cv);
    console.log('Saved CV name:', state.currentUser.cv.personalInfo.fullName);

    // Close modal
    closeCVEditModal();

    // Force show CV view
    state.selectedProfileId = state.currentUser.id;
    
    // Wait for modal to close then render
    setTimeout(() => {
        const container = document.getElementById('profile-cv-container');
        if (container) {
            renderCVView();
            console.log('CV rendered after save');
        }
    }, 100);

    // Show success
    showToast('CV saved successfully!', 'success');
}

function closeCVEditModal() {
    document.getElementById('cv-edit-modal').classList.add('hidden-section');
    // Re-render CV view to show saved data
    setTimeout(() => {
        state.selectedProfileId = state.currentUser.id;
        renderCVView();
    }, 50);
}

function renderCVView() {
    const container = document.getElementById('profile-cv-container');
    const userId = state.selectedProfileId;
    
    console.log('=== RENDER CV VIEW ===');
    console.log('userId:', userId);
    console.log('currentUser.id:', state.currentUser.id);
    console.log('currentUser.cv:', state.currentUser.cv);
    
    // For own profile, always use currentUser.cv directly
    let cv = null;
    let user = null;
    
    if (userId === state.currentUser.id || userId === 'current') {
        // Viewing own profile - use currentUser.cv directly
        cv = state.currentUser.cv;
        user = state.currentUser;
        console.log('Viewing own profile, using currentUser.cv');
    } else {
        // Viewing someone else's profile
        user = state.users.find(u => u.id === userId);
        if (user) {
            cv = user.cv;
            console.log('Viewing other profile, using user.cv');
        }
    }
    
    console.log('user:', user);
    console.log('cv:', cv);
    console.log('cv.personalInfo:', cv?.personalInfo);
    console.log('cv.personalInfo.fullName:', cv?.personalInfo?.fullName);
    
    // Check if CV exists and has data
    const hasPersonalInfo = cv?.personalInfo?.fullName && cv.personalInfo.fullName.trim() !== '';
    const hasWork = cv?.workExperience && cv.workExperience.length > 0;
    const hasEducation = cv?.education && cv.education.length > 0;
    const hasSkills = cv?.skills && cv.skills.length > 0;
    const hasSummary = cv?.summary && cv.summary.trim() !== '';
    
    const hasCV = hasPersonalInfo || hasWork || hasEducation || hasSkills || hasSummary;
    
    console.log('hasPersonalInfo:', hasPersonalInfo);
    console.log('hasWork:', hasWork);
    console.log('hasEducation:', hasEducation);
    console.log('hasSkills:', hasSkills);
    console.log('hasSummary:', hasSummary);
    console.log('hasCV:', hasCV);
    
    if (!hasCV) {
        console.log('No CV data, showing create button');
        if (userId === state.currentUser.id || userId === 'current') {
            container.innerHTML = `<div class="p-8 text-center glass rounded-xl border border-dashed border-slate-700"><i class="fa-solid fa-file-lines text-4xl text-slate-600 mb-3"></i><h3 class="text-lg font-bold text-white mb-2">No CV Yet</h3><p class="text-slate-400 mb-4">Create a professional CV to showcase your skills.</p><button onclick="openCVEditModal()" class="bg-dz-primary hover:bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold transition"><i class="fa-solid fa-plus mr-2"></i> Create CV</button></div>`;
        } else {
            container.innerHTML = '<div class="p-8 text-center text-slate-500">No CV available.</div>';
        }
        return;
    }

    const isOwnProfile = userId === state.currentUser.id || userId === 'current';
    
    // Check privacy
    const isFriend = state.currentUser.friends && state.currentUser.friends.includes(userId);
    if (cv.privacy === 'private' && !isOwnProfile) {
        container.innerHTML = '<div class="p-8 text-center text-slate-500"><i class="fa-solid fa-lock text-2xl mb-2"></i><p>This CV is private.</p></div>';
        return;
    }
    if (cv.privacy === 'friends' && !isOwnProfile && !isFriend) {
        container.innerHTML = '<div class="p-8 text-center text-slate-500"><i class="fa-solid fa-user-group text-2xl mb-2"></i><p>This CV is visible to friends only.</p></div>';
        return;
    }

    // Helper function to format date
    

    // Show full CV preview with Edit button on top
    container.innerHTML = `
        <div class="bg-white text-slate-900 rounded-xl shadow-xl overflow-hidden">
            <!-- Top Bar with Edit Button -->
            <div class="bg-gradient-to-r from-slate-800 to-slate-900 px-6 py-4 flex justify-between items-center">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                        <i class="fa-solid fa-file-lines text-emerald-400 text-xl"></i>
                    </div>
                    <div>
                        <h2 class="text-lg font-bold text-white">Curriculum Vitae</h2>
                        <p class="text-xs text-slate-400">${cv.personalInfo.fullName || user.name}</p>
                    </div>
                </div>
                ${isOwnProfile ? `
                    <button onclick="openCVEditModal()" class="bg-dz-primary hover:bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-medium transition flex items-center gap-2 shadow-lg">
                        <i class="fa-solid fa-pen"></i>
                        <span>Edit CV</span>
                    </button>
                ` : ''}
            </div>

            <!-- CV Content -->
            <div class="p-6 md:p-8">
                <!-- Header with Personal Info -->
                <div class="border-b-4 border-emerald-500 pb-6 mb-6">
                    <div class="mb-4">
                        <h1 class="text-3xl font-bold text-slate-900 mb-1">${cv.personalInfo.fullName || user.name}</h1>
                        <p class="text-emerald-600 font-medium text-lg">${cv.personalInfo.title || ''}</p>
                    </div>
                    <div class="flex flex-wrap gap-4 text-sm text-slate-600">
                        ${cv.personalInfo.email ? `<span class="flex items-center gap-2"><i class="fa-solid fa-envelope text-emerald-500"></i> ${cv.personalInfo.email}</span>` : ''}
                        ${cv.personalInfo.phone ? `<span class="flex items-center gap-2"><i class="fa-solid fa-phone text-emerald-500"></i> ${cv.personalInfo.phone}</span>` : ''}
                        ${cv.personalInfo.address ? `<span class="flex items-center gap-2"><i class="fa-solid fa-location-dot text-emerald-500"></i> ${cv.personalInfo.address}</span>` : ''}
                    </div>
                </div>

                <!-- Professional Summary -->
                ${cv.summary ? `
                <div class="mb-6">
                    <h2 class="text-xl font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-align-left text-emerald-500"></i> Professional Summary
                    </h2>
                    <p class="text-slate-700 leading-relaxed">${cv.summary}</p>
                </div>
                ` : ''}

                <!-- Skills -->
                ${cv.skills && cv.skills.length > 0 ? `
                <div class="mb-6">
                    <h2 class="text-xl font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-star text-emerald-500"></i> Skills
                    </h2>
                    <div class="flex flex-wrap gap-2">
                        ${cv.skills.map(skill => `<span class="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium">${skill}</span>`).join('')}
                    </div>
                </div>
                ` : ''}

                <!-- Work Experience -->
                ${cv.workExperience && cv.workExperience.length > 0 ? `
                <div class="mb-6">
                    <h2 class="text-xl font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-briefcase text-emerald-500"></i> Work Experience
                    </h2>
                    ${cv.workExperience.map((exp, idx) => `
                        <div class="mb-5 pb-5 border-b border-slate-100 last:border-0 last:pb-0">
                            <div class="flex flex-col md:flex-row md:justify-between md:items-start mb-2">
                                <div>
                                    <h3 class="font-bold text-lg text-slate-900">${exp.position || 'Position'}</h3>
                                    <p class="text-slate-700 font-medium">${exp.company || 'Company'}</p>
                                    ${exp.location ? `<p class="text-sm text-slate-600"><i class="fa-solid fa-location-dot mr-1"></i> ${exp.location}</p>` : ''}
                                </div>
                                <div class="text-right text-sm text-slate-600 mt-2 md:mt-0">
                                    <p class="font-medium">${formatDate(exp.startDate)} - ${exp.current ? '<span class="text-emerald-600 font-bold">Present</span>' : formatDate(exp.endDate)}</p>
                                </div>
                            </div>
                            ${exp.description ? `<p class="text-slate-700 mt-3 leading-relaxed">${exp.description}</p>` : ''}
                        </div>
                    `).join('')}
                </div>
                ` : ''}

                <!-- Education -->
                ${cv.education && cv.education.length > 0 ? `
                <div class="mb-6">
                    <h2 class="text-xl font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-graduation-cap text-emerald-500"></i> Education
                    </h2>
                    ${cv.education.map((edu, idx) => `
                        <div class="mb-4 pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                            <div class="flex flex-col md:flex-row md:justify-between md:items-start">
                                <div>
                                    <h3 class="font-bold text-slate-900">${edu.degree || 'Degree'}</h3>
                                    <p class="text-slate-700">${edu.institution || 'Institution'}</p>
                                    ${edu.location ? `<p class="text-sm text-slate-600"><i class="fa-solid fa-location-dot mr-1"></i> ${edu.location}</p>` : ''}
                                </div>
                                <div class="text-right text-sm text-slate-600 mt-2 md:mt-0">
                                    <p>${formatDate(edu.startDate)} - ${formatDate(edu.endDate)}</p>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                ` : ''}

                <!-- Languages -->
                ${cv.languages && cv.languages.length > 0 ? `
                <div class="mb-6">
                    <h2 class="text-xl font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-language text-emerald-500"></i> Languages
                    </h2>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        ${cv.languages.map(lang => `
                            <div class="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                                <span class="font-medium text-slate-900">${lang.language || 'Language'}</span>
                                <span class="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">${lang.proficiency || 'Level'}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}

                <!-- Certifications -->
                ${cv.certifications && cv.certifications.length > 0 ? `
                <div class="mb-6">
                    <h2 class="text-xl font-bold text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-certificate text-emerald-500"></i> Certifications
                    </h2>
                    ${cv.certifications.map(cert => `
                        <div class="mb-3 p-4 bg-slate-50 rounded-lg border-l-4 border-emerald-500">
                            <h3 class="font-bold text-slate-900">${cert.name || 'Certification'}</h3>
                            <p class="text-slate-700 text-sm">${cert.organization || ''} ${cert.issueDate ? `<span class="text-slate-500">• Issued: ${formatDate(cert.issueDate)}</span>` : ''}</p>
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

function resetCVToDefaults() {
    openConfirmModal(
        'Reset CV?',
        '<div class="text-left text-sm"><p class="mb-2"><strong>This will clear ALL your CV data:</strong></p><ul class="list-disc list-inside text-slate-400 space-y-1"><li>Personal Information</li><li>Professional Summary</li><li>Work Experience</li><li>Education</li><li>Languages</li><li>Certifications</li></ul><p class="mt-3 text-amber-400"><strong>Note:</strong> Your profile skills will be kept.</p></div>',
        '<i class="fa-solid fa-triangle-exclamation text-red-400 mr-2"></i> Reset CV',
        () => {
            // Clear everything except basic structure and profile skills
            state.currentUser.cv = {
                privacy: 'public',
                personalInfo: {
                    fullName: '',
                    email: '',
                    phone: '',
                    address: '',
                    title: ''
                },
                summary: '',
                workExperience: [],
                education: [],
                skills: state.currentUser.skills || [],
                languages: [],
                certifications: []
            };
            saveData();
            closeConfirmModal();
            // Re-open editor with blank form
            openCVEditModal();
            showToast('CV has been reset to blank', 'info');
        }
    );
}

function deleteCV() {
    openConfirmModal(
        'Delete CV Permanently?',
        '<div class="text-left text-sm"><p class="mb-3 text-red-400"><strong>⚠️ Warning: This action CANNOT be undone!</strong></p><p class="mb-2">This will permanently delete:</p><ul class="list-disc list-inside text-slate-400 space-y-1"><li>All Personal Information</li><li>Professional Summary</li><li>Work Experience</li><li>Education</li><li>Skills (from CV only)</li><li>Languages</li><li>Certifications</li></ul><p class="mt-3 text-slate-500">Your profile skills will remain intact.</p></div>',
        '<i class="fa-solid fa-trash text-red-500 mr-2"></i> Delete CV',
        () => {
            // Completely remove CV
            state.currentUser.cv = null;
            saveData();
            closeConfirmModal();
            closeCVEditModal();
            
            // Re-render CV view to show "Create CV" button
            state.selectedProfileId = state.currentUser.id;
            setTimeout(() => {
                renderCVView();
            }, 100);
            
            showToast('CV deleted permanently', 'info');
        }
    );
}

function downloadCV() {
    showToast('PDF download coming soon!', 'info');
}

// Expose CV functions globally for inline HTML handlers
if (typeof window !== 'undefined') {
    window.openCVEditModal = openCVEditModal;
    window.closeCVEditModal = closeCVEditModal;
    window.saveCV = saveCV;
    window.downloadCV = downloadCV;
    window.deleteCV = deleteCV;
    window.resetCVToDefaults = resetCVToDefaults;
    window.renderCVView = renderCVView;
    window.addWorkExperience = addWorkExperience;
    window.updateWorkExperience = updateWorkExperience;
    window.removeWorkExperience = removeWorkExperience;
    window.addEducation = addEducation;
    window.updateEducation = updateEducation;
    window.removeEducation = removeEducation;
    window.addCVSkill = addCVSkill;
    window.removeCVSkill = removeCVSkill;
    window.addLanguage = addLanguage;
    window.updateLanguage = updateLanguage;
    window.removeLanguage = removeLanguage;
    window.addCertification = addCertification;
    window.updateCertification = updateCertification;
    window.removeCertification = removeCertification;
    window.updateCVPreview = updateCVPreview;
}

// ==================== END CV MANAGEMENT ====================
    
