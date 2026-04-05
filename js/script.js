document.addEventListener('DOMContentLoaded', () => {
    // Select DOM elements
    const loginSection = document.getElementById('login-section');
    const mainDashboard = document.getElementById('main-dashboard');
    const loginForm = document.getElementById('login-form');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const navItems = document.querySelectorAll('.nav-item');
    const sectionContent = document.getElementById('section-content');
    const userDisplayName = document.getElementById('user-display-name');
    const modal = document.getElementById('modal-container');
    const modalBody = document.getElementById('modal-body');
    const closeModal = document.querySelector('.close-modal');
    const alertsBadge = document.getElementById('alerts-badge');

    let currentRole = 'admin'; 
    let currentUser = null;
    let lastCheckedAlertCount = 0;

    // Handle role switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentRole = btn.getAttribute('data-role');
        });
    });

    // Handle Login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const userVal = document.getElementById('username').value;
        const passVal = document.getElementById('password').value;
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));

        let authenticated = false;

        if (currentRole === 'admin') {
            if (userVal === data.admin.username && passVal === data.admin.password) {
                currentUser = { name: "المدير العام", role: 'admin' };
                authenticated = true;
            }
        } else {
            const emp = data.employees.find(e => e.username === userVal && e.password === passVal);
            if (emp) {
                currentUser = { name: emp.name, role: 'employee' };
                authenticated = true;
            }
        }

        if (authenticated) {
            loginSection.classList.add('hidden');
            mainDashboard.classList.remove('hidden');
            userDisplayName.innerText = `مرحباً، ${currentUser.name}`;
            
            // Toggle admin links visibility
            const adminLinks = document.querySelectorAll('.admin-only');
            adminLinks.forEach(el => {
                if (currentRole === 'admin') {
                    el.style.display = 'flex'; // Show for admin
                } else {
                    el.style.display = 'none'; // Hide for employees
                }
            });

            updateAlertsBadge();
            loadSection('kb-section');
        } else {
            alert('بيانات الدخول غير صحيحة!');
        }
    });

    function updateAlertsBadge() {
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        const newAlerts = data.alerts.length - lastCheckedAlertCount;
        if (newAlerts > 0) {
            alertsBadge.innerText = newAlerts;
            alertsBadge.classList.remove('hidden');
        } else {
            alertsBadge.classList.add('hidden');
        }
    }

    // Handle Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if (item.classList.contains('logout')) {
                logout();
                return;
            }
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            const target = item.getAttribute('data-target');
            
            if (target === 'alerts-section') {
                const data = JSON.parse(localStorage.getItem('otobeesy_data'));
                lastCheckedAlertCount = data.alerts.length;
                alertsBadge.classList.add('hidden');
            }
            
            loadSection(target);
        });
    });

    function loadSection(sectionId) {
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        let html = '';

        switch (sectionId) {
            case 'kb-section': html = renderKB(data); break;
            case 'alerts-section': html = renderAlerts(data); break;
            case 'shipping-section': html = renderShipping(data); break;
            case 'buses-section': html = renderBuses(data); break;
            case 'training-section': html = renderTraining(data); break;
            case 'booking-info-section': html = renderBookingInfo(data); break;
            case 'routes-section': html = renderRoutes(data); break;
            case 'admin-panel': html = renderAdminPanel(data); break;
            default: html = '<h2 class="text-center">قيد التطوير...</h2>';
        }

        sectionContent.innerHTML = html;
        attachSectionEvents(sectionId);
    }

    // --- Renderers ---

    function renderKB(data) {
        return `
            <div class="section-header">
                <h2>قاعدة المعرفة (KB) - 4K</h2>
            </div>
            <div class="search-box mb-4">
                <input type="text" id="kb-search" placeholder="ابحث في المحافظات والمكاتب..." class="glass-panel">
            </div>
            <div class="kb-grid">
                ${data.governorates.map(gov => `
                    <div class="card 3d-card glass-panel">
                        <h3 class="text-primary"><i class="fas fa-map-marker-alt"></i> ${gov.name}</h3>
                        <div class="centers-list mt-3">
                            ${gov.centers.map(center => `<button class="btn-sm m-1" onclick="showCenterDetails('${center}')">${center}</button>`).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="offices-section mt-5">
                <h3><i class="fas fa-building text-primary"></i> مكاتب اتوبيسي (العاصمة)</h3>
                <table class="data-table mt-3">
                    <thead>
                        <tr>
                            <th>الكود</th>
                            <th>المكتب</th>
                            <th>العنوان</th>
                            <th>الشحن</th>
                            <th>الموظفين</th>
                        </tr>
                    </thead>
                    <tbody id="offices-table-body">
                        ${data.offices.map(office => `
                            <tr>
                                <td><span class="badge">${office.code}</span></td>
                                <td>${office.name}</td>
                                <td>${office.address}</td>
                                <td>${office.shippingAllowed ? '<span class="text-success">متاح</span>' : '<span class="text-primary">غير متاح</span>'}</td>
                                <td><button class="btn-sm" onclick="viewOfficeStaff('${office.id}')">التفاصيل</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderAlerts(data) {
        return `
            <div class="section-header">
                <h2>التنبيهات الإدارية</h2>
            </div>
            <div class="alerts-list">
                ${data.alerts.slice().reverse().map(a => `
                    <div class="card glass-panel mb-3" style="border-right: 4px solid var(--primary-color)">
                        <div class="d-flex justify-content-between">
                            <span class="text-primary font-weight-bold">${a.date}</span>
                        </div>
                        <p class="mt-2" style="font-size: 1.2rem">${a.text}</p>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderShipping(data) {
        return `
            <div class="section-header">
                <h2>إدارة الشحن والطرود</h2>
            </div>
            <div class="login-tabs mb-4">
                <button class="tab-btn active" onclick="switchShippingTab('search')">البحث ببوليصة</button>
                <button class="tab-btn" onclick="switchShippingTab('rates')">الأسعار والمواد</button>
                <button class="tab-btn" onclick="switchShippingTab('complaint')">نماذج الشكاوى</button>
            </div>
            <div id="shipping-tab-content">
                <div id="ship-search-view" class="card glass-panel">
                    <input type="text" id="shipping-search" placeholder="ادخل رقم بوليصة الشحن..." class="glass-panel w-100 p-3 mb-3">
                    <div id="shipping-result" class="hidden"></div>
                </div>
                <div id="ship-rates-view" class="hidden">
                    <table class="data-table">
                        <thead>
                            <tr><th>نوع الشحنة</th><th>السعر التقديري</th><th>الحالة</th></tr>
                        </thead>
                        <tbody>
                            ${data.shippingScripts.rates.map(r => `
                                <tr>
                                    <td>${r.item}</td>
                                    <td>${r.price}</td>
                                    <td>${r.allowed ? '<span class="text-success">مسموح</span>' : '<span class="text-primary">ممنوع شحنه</span>'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div id="ship-complaint-view" class="hidden">
                    <div class="card glass-panel">
                        <h3>اسكربت الشكوى الجاهز</h3>
                        <pre id="complaint-text" class="p-3 mt-3" style="background:#000; border-radius:10px">${data.shippingScripts.complaint}</pre>
                        <button class="btn-login mt-3" onclick="copyText(document.getElementById('complaint-text').innerText)">نسخ الاسكربت</button>
                    </div>
                </div>
            </div>
        `;
    }

    function renderBuses(data) {
        return `
            <div class="section-header">
                <h2>أسطول باصات اتوبيسي</h2>
            </div>
            <div class="kb-grid">
                ${data.buses.map(bus => `
                    <div class="card 3d-card glass-panel">
                        <img src="${bus.photos[0]}" style="width:100%; border-radius:10px; height:200px; object-fit:cover">
                        <h3 class="mt-3 text-primary">${bus.category}</h3>
                        <p class="mt-2"><i class="fas fa-users"></i> السعة: ${bus.capacity} راكب</p>
                        <p><i class="fas fa-star"></i> الضيافة: ${bus.services.hospitality}</p>
                        <div class="services-icons mt-3" style="font-size: 1.5rem; display:flex; gap:15px">
                            <i class="fab fa-usb ${bus.services.usb ? 'text-primary' : 'text-muted'}"></i>
                            <i class="fas fa-tv ${bus.services.screen ? 'text-primary' : 'text-muted'}"></i>
                            <i class="fas fa-wifi ${bus.services.wifi ? 'text-primary' : 'text-muted'}"></i>
                        </div>
                        <button class="btn-login mt-3" onclick="viewBusDetails(${bus.id})">أكواد السيارات</button>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderAdminPanel(data) {
        return `
            <div class="section-header">
                <h2>لوحة تحكم المدير العام</h2>
            </div>
            <div class="kb-grid">
                <div class="card glass-panel">
                    <h3 class="text-primary"><i class="fas fa-user-plus"></i> إنشاء حساب موظف</h3>
                    <div class="mt-3">
                        <input type="text" id="new-emp-name" placeholder="الاسم الكامل" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <input type="text" id="new-emp-user" placeholder="اسم المستخدم" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <input type="password" id="new-emp-pass" placeholder="كلمة السر" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <button class="btn-login" onclick="createEmployeeAccount()">إنشاء الحساب</button>
                    </div>
                </div>
                <div class="card glass-panel">
                    <h3 class="text-primary"><i class="fas fa-bell"></i> إرسال تنبيه عام</h3>
                    <textarea id="admin-alert-text" placeholder="اكتب نص التنبيه هنا..." class="w-100 p-2 mt-3 bg-dark border-secondary text-white" rows="4"></textarea>
                    <button class="btn-login mt-2" onclick="sendAdminAlert()">نشر التنبيه</button>
                </div>
                <div class="card glass-panel">
                    <h3 class="text-primary"><i class="fas fa-plus-circle"></i> إضافة مكتب جديد</h3>
                    <div class="mt-3">
                        <input type="text" id="new-off-name" placeholder="اسم المكتب" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <input type="text" id="new-off-code" placeholder="كود المكتب" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <input type="text" id="new-off-addr" placeholder="عنوان المكتب" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <input type="text" id="new-off-loc" placeholder="رابط اللوكيشن" class="w-100 p-2 mb-2 bg-dark border-secondary text-white">
                        <button class="btn-login" onclick="addNewOfficeFromAdmin()">إضافة المكتب</button>
                    </div>
                </div>
                <div class="card glass-panel">
                    <h3 class="text-primary"><i class="fas fa-route"></i> إضافة مسار رحلة</h3>
                    <div class="mt-3">
                        <select id="new-route-from-sel" class="w-100 p-2 mb-2 bg-dark text-white">
                            <option value="">من</option>
                            ${data.governorates.map(g => `<option value="${g.name}">${g.name}</option>`).join('')}
                        </select>
                        <select id="new-route-to-sel" class="w-100 p-2 mb-2 bg-dark text-white">
                            <option value="">إلى</option>
                            ${data.governorates.map(g => `<option value="${g.name}">${g.name}</option>`).join('')}
                        </select>
                        <input type="text" id="new-route-duration" placeholder="المدة (مثال: 3 ساعات)" class="w-100 p-2 mb-2 bg-dark text-white">
                        <input type="text" id="new-route-price" placeholder="السعر" class="w-100 p-2 mb-2 bg-dark text-white">
                        <button class="btn-login" onclick="addNewRoute()">حفظ المسار</button>
                    </div>
                </div>
                <div class="card glass-panel">
                    <h3 class="text-primary"><i class="fas fa-map-marked-alt"></i> إضافة محافظة جديدة</h3>
                    <div class="mt-3">
                        <input type="text" id="new-gov-name" placeholder="اسم المحافظة" class="w-100 p-2 mb-2 bg-dark text-white">
                        <textarea id="new-gov-centers" placeholder="المراكز (افصل بينها بفاصلة , )" class="w-100 p-2 mb-2 bg-dark text-white"></textarea>
                        <button class="btn-login" onclick="addNewGovernorate()">حفظ المحافظة</button>
                    </div>
                </div>
                <div class="card glass-panel">
                    <h3 class="text-primary"><i class="fas fa-users-cog"></i> إدارة الموظفين</h3>
                    <div id="employees-list-admin" class="mt-3">
                        ${data.employees.map(e => `
                            <div class="d-flex justify-content-between border-bottom border-secondary py-2">
                                <span>${e.name} (${e.username})</span>
                                <button class="btn-sm btn-danger" onclick="deleteEmployee('${e.id}')">حذف</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    function renderTraining(data) {
        return `
            <div class="section-header">
                <h2>اسكربتات التدريب والجودة</h2>
            </div>
            ${data.trainingScripts.map((s, i) => `
                <div class="card glass-panel mb-4">
                    <div class="d-flex justify-content-between align-items-center">
                        <h3 class="text-primary">${s.title}</h3>
                        <button class="btn-sm" onclick="copyText(document.getElementById('ts-${i}').innerText)">نسخ</button>
                    </div>
                    <pre id="ts-${i}" class="mt-3 p-3 bg-dark rounded text-white" style="white-space:pre-wrap">${s.content}</pre>
                </div>
            `).join('')}
        `;
    }

    function renderBookingInfo(data) {
        return `
            <div class="section-header">
                <h2>سياسات الحجز والدفع</h2>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>الوسيلة</th><th>الدفع</th><th>التعديل/الإلغاء</th></tr>
                </thead>
                <tbody>
                    ${data.bookingMethods.map(m => `
                        <tr>
                            <td><strong>${m.method}</strong></td>
                            <td>${m.payment}</td>
                            <td>${m.modification}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div class="card glass-panel mt-4">
                <h3 class="text-primary">خدمة العودة المفتوحة</h3>
                <p class="mt-3">${data.openReturn.description}</p>
                <ul class="mt-2 px-4">
                    ${data.openReturn.terms.map(t => `<li class="mb-1">${t}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    function renderRoutes(data) {
        return `
            <div class="section-header">
                <h2>استعلام مسارات الرحلات</h2>
            </div>
            <div class="card glass-panel">
                <div class="row d-flex gap-3">
                    <select id="r-from" class="flex-grow-1 p-3 bg-dark text-white border-secondary rounded">
                        <option value="">من محافظة</option>
                        ${data.governorates.map(g => `<option value="${g.name}">${g.name}</option>`).join('')}
                    </select>
                    <select id="r-to" class="flex-grow-1 p-3 bg-dark text-white border-secondary rounded">
                        <option value="">إلى محافظة</option>
                        ${data.governorates.map(g => `<option value="${g.name}">${g.name}</option>`).join('')}
                    </select>
                    <button class="btn-login px-5" onclick="findRoute()">بحث</button>
                </div>
                <div id="route-result-view" class="mt-4 text-center h3 text-primary"></div>
            </div>
        `;
    }

    // --- Global Actions ---

    window.createEmployeeAccount = () => {
        const name = document.getElementById('new-emp-name').value;
        const user = document.getElementById('new-emp-user').value;
        const pass = document.getElementById('new-emp-pass').value;
        if (!name || !user || !pass) return alert('يرجى ملء جميع الحقول');

        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        
        // Check if username exists
        if (data.employees.find(e => e.username === user)) {
            return alert('اسم المستخدم موجود بالفعل!');
        }

        data.employees.push({ 
            id: 'EMP' + Date.now(), 
            username: user, 
            password: pass, 
            name: name 
        });
        
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        alert('تم إنشاء حساب الموظف بنجاح: ' + name);
        loadSection('admin-panel');
    };

    window.deleteEmployee = (id) => {
        if (!confirm('هل تريد حذف هذا الحساب؟')) return;
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        data.employees = data.employees.filter(e => e.id !== id);
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        loadSection('admin-panel');
    };

    window.sendAdminAlert = () => {
        const text = document.getElementById('admin-alert-text').value;
        if (!text) return alert('اكتب نص التنبيه');
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        data.alerts.push({ id: Date.now(), text, date: new Date().toLocaleDateString() });
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        alert('تم نشر التنبيه للموظفين');
        document.getElementById('admin-alert-text').value = '';
    };

    window.addNewRoute = () => {
        const from = document.getElementById('new-route-from-sel').value;
        const to = document.getElementById('new-route-to-sel').value;
        const dur = document.getElementById('new-route-duration').value;
        const price = document.getElementById('new-route-price').value;
        if (!from || !to || !dur || !price) return alert('أكمل بيانات المسار');
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        data.routes.push({ from, to, duration: dur, price });
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        alert('تم إضافة المسار');
        loadSection('admin-panel');
    };

    window.addNewGovernorate = () => {
        const name = document.getElementById('new-gov-name').value;
        const centers = document.getElementById('new-gov-centers').value;
        if (!name || !centers) return alert('أدخل المحافظة والمراكز');
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        data.governorates.push({ 
            id: Date.now(), 
            name, 
            centers: centers.split(',').map(c => c.trim()) 
        });
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        alert('تم إضافة المحافظة');
        loadSection('admin-panel');
    };

    window.addNewOfficeFromAdmin = () => {
        const name = document.getElementById('new-off-name').value;
        const code = document.getElementById('new-off-code').value;
        const addr = document.getElementById('new-off-addr').value;
        const loc = document.getElementById('new-off-loc').value;
        
        if (!name || !code) return alert('أدخل الاسم والكود على الأقل');
        
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        data.offices.push({ 
            id: 'OFF' + Date.now(), 
            name, 
            code, 
            address: addr || "سيتم التحديث", 
            location: loc || "#",
            morningShift: ["-", "-"], 
            eveningShift: ["-", "-"] 
        });
        
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        alert('تم إضافة المكتب بنجاح');
        loadSection('admin-panel');
    };

    window.viewOfficeStaff = (officeId) => {
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        const office = data.offices.find(o => o.id === officeId);
        modalBody.innerHTML = `
            <h2 class="text-primary mb-4">${office.name} (كود: ${office.code})</h2>
            <div class="staff-grid d-flex gap-4">
                <div class="card glass-panel flex-grow-1">
                    <h4><i class="fas fa-sun text-primary"></i> الشيفت الصباحي</h4>
                    <p class="mt-2 h5">${office.morningShift[0]} | ${office.morningShift[1]}</p>
                </div>
                <div class="card glass-panel flex-grow-1">
                    <h4><i class="fas fa-moon text-primary"></i> الشيفت المسائي</h4>
                    <p class="mt-2 h5">${office.eveningShift[0]} | ${office.eveningShift[1]}</p>
                </div>
            </div>
            ${currentRole === 'admin' ? `
                <div class="mt-4 card glass-panel">
                    <h4>تحديث البيانات</h4>
                    <div class="d-flex gap-2 mt-3">
                        <select id="s-type" class="bg-dark text-white p-2 rounded">
                            <option value="morning">صباحي</option>
                            <option value="evening">مسائي</option>
                        </select>
                        <input type="text" id="s-name" placeholder="الاسم" class="flex-grow-1 p-2 bg-dark text-white border-secondary">
                        <input type="text" id="s-phone" placeholder="الهاتف" class="flex-grow-1 p-2 bg-dark text-white border-secondary">
                        <button class="btn-sm" onclick="updateOfficeStaff('${office.id}')">حفظ</button>
                    </div>
                </div>
            ` : ''}
        `;
        modal.classList.remove('hidden');
    };

    window.updateOfficeStaff = (id) => {
        const type = document.getElementById('s-type').value;
        const name = document.getElementById('s-name').value;
        const phone = document.getElementById('s-phone').value;
        if (!name || !phone) return alert('أكمل البيانات');
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        const idx = data.offices.findIndex(o => o.id === id);
        if (type === 'morning') data.offices[idx].morningShift = [name, phone];
        else data.offices[idx].eveningShift = [name, phone];
        localStorage.setItem('otobeesy_data', JSON.stringify(data));
        alert('تم التحديث');
        viewOfficeStaff(id);
    };

    window.switchShippingTab = (tab) => {
        document.getElementById('ship-search-view').classList.add('hidden');
        document.getElementById('ship-rates-view').classList.add('hidden');
        document.getElementById('ship-complaint-view').classList.add('hidden');
        document.getElementById(`ship-${tab}-view`).classList.remove('hidden');
    };

    window.showCenterDetails = (c) => {
        modalBody.innerHTML = `
            <h2 class="text-primary mb-3">تفاصيل مركز ${c}</h2>
            <div class="card glass-panel">
                <p class="h5"><strong>الموقع:</strong> شارع المحطة الرئيسي</p>
                <p class="mt-3"><strong>اللوكيشن:</strong> <a href="https://maps.google.com" target="_blank" class="text-primary">رابط الخريطة <i class="fas fa-external-link-alt"></i></a></p>
                <div class="alert-badge mt-4 p-3" style="background:rgba(230, 57, 70, 0.1); border:1px solid var(--primary-color)">
                    تنبيه: يرجى التنسيق مع المكتب قبل إرسال شحنات الطرود الكبيرة.
                </div>
            </div>
        `;
        modal.classList.remove('hidden');
    };

    window.findRoute = () => {
        const from = document.getElementById('r-from').value;
        const to = document.getElementById('r-to').value;
        const view = document.getElementById('route-result-view');
        if (!from || !to) return alert('اختر المحافظات');
        const data = JSON.parse(localStorage.getItem('otobeesy_data'));
        const route = data.routes.find(r => (r.from === from && r.to === to) || (r.from === to && r.to === from));
        if (route) view.innerHTML = `المدة: ${route.duration} | السعر: ${route.price}`;
        else view.innerHTML = "عذراً، المسار غير متوفر حالياً";
    };

    window.copyText = (t) => {
        navigator.clipboard.writeText(t).then(() => alert('تم النسخ'));
    };

    function logout() {
        mainDashboard.classList.add('hidden');
        loginSection.classList.remove('hidden');
        currentUser = null;
    }

    closeModal.onclick = () => modal.classList.add('hidden');

    function attachSectionEvents(sectionId) {
        if (sectionId === 'shipping-section') {
            const s = document.getElementById('shipping-search');
            s.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') {
                    const res = document.getElementById('shipping-result');
                    res.innerHTML = `
                        <div class="mt-4 glass-panel p-4" style="border: 1px solid var(--primary-color)">
                            <h4 class="text-primary mb-4 text-center">تفاصيل بوليصة الشحن: ${s.value}</h4>
                            <table class="data-table">
                                <tr>
                                    <th>العميل المستلم</th>
                                    <td>أحمد محمود حسن</td>
                                    <th>رقم الهاتف</th>
                                    <td>01223456789</td>
                                </tr>
                                <tr>
                                    <th>الراسل</th>
                                    <td>شركة النيل للتجارة</td>
                                    <th>هاتف الراسل</th>
                                    <td>01001234567</td>
                                </tr>
                                <tr>
                                    <th>نوع الشحنة</th>
                                    <td>طرد ملابس (كرتونة)</td>
                                    <th>حالة الدفع</th>
                                    <td><span class="text-success">مدفوع</span></td>
                                </tr>
                                <tr>
                                    <th>مكتب الاستلام</th>
                                    <td>مكتب رمسيس الرئيسي</td>
                                    <th>ملاحظات</th>
                                    <td>يرجى الحذر - محتويات قابلة للكسر</td>
                                </tr>
                            </table>
                            <div class="mt-3 text-center">
                                <button class="btn-sm" onclick="alert('تم طباعة التفاصيل')"><i class="fas fa-print"></i> طباعة البوليصة</button>
                            </div>
                        </div>
                    `;
                    res.classList.remove('hidden');
                }
            });
        }
        if (sectionId === 'kb-section') {
            const input = document.getElementById('kb-search');
            input.addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase();
                document.querySelectorAll('.kb-grid .card').forEach(c => {
                    c.style.display = c.innerText.toLowerCase().includes(term) ? '' : 'none';
                });
                document.querySelectorAll('#offices-table-body tr').forEach(r => {
                    r.style.display = r.innerText.toLowerCase().includes(term) ? '' : 'none';
                });
            });
        }
    }
});
