// 全局变量
let familyData = [];
let chartInstance = null;
let currentMember = null;
let isEditMode = false;
let isLoading = false;

// 后端 API 配置（使用 LeanCloud 作为示例 BaaS）
const API_CONFIG = {
    appId: 'YOUR_APP_ID',
    appKey: 'YOUR_APP_KEY',
    serverURL: 'https://your-app-id.lc-cn-n1-shared.com'
};

// 检查 API 配置是否有效
function isApiConfigValid() {
    return API_CONFIG.appId && API_CONFIG.appId !== 'YOUR_APP_ID' && 
           API_CONFIG.appKey && API_CONFIG.appKey !== 'YOUR_APP_KEY' && 
           API_CONFIG.serverURL && API_CONFIG.serverURL !== 'https://your-app-id.lc-cn-n1-shared.com';
}

// 显示加载状态
function showLoading(message = '加载中...') {
    isLoading = true;
    // 这里可以添加加载状态的 UI 元素
    console.log(message);
}

// 隐藏加载状态
function hideLoading() {
    isLoading = false;
    // 这里可以移除加载状态的 UI 元素
    console.log('加载完成');
}

// 显示错误提示
function showError(message) {
    alert(message);
}

// 显示配置提示
function showConfigAlert() {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'config-alert';
    alertDiv.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background-color: #ffcccc;
        color: #cc0000;
        padding: 15px;
        text-align: center;
        z-index: 1000;
        border-bottom: 2px solid #cc0000;
        font-weight: bold;
    `;
    alertDiv.innerHTML = `
        🔧 云端配置未完成！请联系管理员配置 LeanCloud 密钥，否则数据将无法保存到云端。
        <br>
        <small>查看 DEPLOYMENT.md 了解配置步骤</small>
    `;
    document.body.insertBefore(alertDiv, document.body.firstChild);
}

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    // 检查 API 配置
    if (!isApiConfigValid()) {
        showConfigAlert();
    }
    
    await loadData();
    renderMemberList();
    renderFamilyTree();
    setupEventListeners();
}

// 数据加载
async function loadData() {
    showLoading('加载数据中...');
    try {
        if (isApiConfigValid()) {
            const response = await fetch(`${API_CONFIG.serverURL}/1.1/classes/FamilyMembers`, {
                headers: {
                    'X-LC-Id': API_CONFIG.appId,
                    'X-LC-Key': API_CONFIG.appKey,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const result = await response.json();
                familyData = result.results || [];
                // 保存到本地缓存
                saveToLocalStorage();
            } else {
                console.warn('无法从云端加载数据，尝试从本地缓存读取');
                // 从本地缓存读取
                const cachedData = loadFromLocalStorage();
                if (cachedData && cachedData.length > 0) {
                    familyData = cachedData;
                    showError('云端加载失败，已使用本地缓存数据');
                } else {
                    console.warn('本地缓存也无数据，使用示例数据');
                    familyData = getSampleData();
                }
            }
        } else {
            console.warn('API 配置无效，尝试从本地缓存读取');
            const cachedData = loadFromLocalStorage();
            if (cachedData && cachedData.length > 0) {
                familyData = cachedData;
            } else {
                console.warn('本地缓存无数据，使用示例数据');
                familyData = getSampleData();
            }
        }
    } catch (error) {
        console.error('加载数据失败:', error);
        // 从本地缓存读取
        const cachedData = loadFromLocalStorage();
        if (cachedData && cachedData.length > 0) {
            familyData = cachedData;
            showError('网络错误，已使用本地缓存数据');
        } else {
            console.warn('本地缓存也无数据，使用示例数据');
            familyData = getSampleData();
        }
    } finally {
        hideLoading();
    }
}

// 保存到本地缓存
function saveToLocalStorage() {
    try {
        localStorage.setItem('familyData', JSON.stringify(familyData));
    } catch (error) {
        console.error('保存到本地缓存失败:', error);
    }
}

// 从本地缓存加载
function loadFromLocalStorage() {
    try {
        const data = localStorage.getItem('familyData');
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error('从本地缓存加载失败:', error);
        return null;
    }
}

// 保存数据到云端
async function saveData() {
    showLoading('保存数据中...');
    try {
        if (isApiConfigValid()) {
            for (const member of familyData) {
                const objectId = member.objectId;
                if (objectId) {
                    await updateMember(objectId, member);
                } else {
                    await createMember(member);
                }
            }
            // 保存到本地缓存
            saveToLocalStorage();
            return true;
        } else {
            // API 配置无效，只保存到本地缓存
            saveToLocalStorage();
            showError('云端配置未完成，数据已保存到本地缓存');
            return false;
        }
    } catch (error) {
        console.error('保存数据失败:', error);
        // 保存到本地缓存作为备份
        saveToLocalStorage();
        showError('云端保存失败，请检查网络或配置，数据已保存到本地缓存');
        return false;
    } finally {
        hideLoading();
    }
}

async function createMember(member) {
    const response = await fetch(`${API_CONFIG.serverURL}/1.1/classes/FamilyMembers`, {
        method: 'POST',
        headers: {
            'X-LC-Id': API_CONFIG.appId,
            'X-LC-Key': API_CONFIG.appKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(member)
    });
    return await response.json();
}

async function updateMember(objectId, member) {
    const response = await fetch(`${API_CONFIG.serverURL}/1.1/classes/FamilyMembers/${objectId}`, {
        method: 'PUT',
        headers: {
            'X-LC-Id': API_CONFIG.appId,
            'X-LC-Key': API_CONFIG.appKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(member)
    });
    return await response.json();
}

async function deleteMember(objectId) {
    const response = await fetch(`${API_CONFIG.serverURL}/1.1/classes/FamilyMembers/${objectId}`, {
        method: 'DELETE',
        headers: {
            'X-LC-Id': API_CONFIG.appId,
            'X-LC-Key': API_CONFIG.appKey
        }
    });
    return await response.json();
}

// 示例数据
function getSampleData() {
    return [
        {
            id: '1',
            generation: 20,
            generationChinese: '廿世',
            name: '黄德明',
            styleName: '字光明',
            birthYear: 1737,
            deathYear: 1809,
            birthLunar: '康熙五十六年',
            deathLunar: '嘉庆十四年',
            fatherId: null,
            spouses: [{ name: '李氏', birth: '1740', death: '1810', note: '诰封安人' }],
            children: { sons: ['黄伦文', '黄伦武'], daughters: ['黄氏（适张）'] },
            adoption: '',
            biography: '清太学生，以子贵诰封奉直大夫',
            avatar: ''
        },
        {
            id: '2',
            generation: 21,
            generationChinese: '廿一世',
            name: '黄伦文',
            styleName: '字成章',
            birthYear: 1760,
            deathYear: 1825,
            birthLunar: '乾隆二十五年',
            deathLunar: '道光五年',
            fatherId: '1',
            spouses: [{ name: '王氏', birth: '1765', death: '1830', note: '' }],
            children: { sons: ['黄肇修', '黄肇基'], daughters: ['黄氏（适李）'] },
            adoption: '',
            biography: '邑庠生，候选训导',
            avatar: ''
        },
        {
            id: '3',
            generation: 21,
            generationChinese: '廿一世',
            name: '黄伦武',
            styleName: '字建功',
            birthYear: 1765,
            deathYear: 1830,
            birthLunar: '乾隆三十年',
            deathLunar: '道光十年',
            fatherId: '1',
            spouses: [{ name: '陈氏', birth: '1770', death: '1835', note: '' }],
            children: { sons: ['黄肇业'], daughters: [] },
            adoption: '',
            biography: '太学生，诰封武德骑尉',
            avatar: ''
        }
    ];
}

// 渲染成员列表
function renderMemberList(searchTerm = '') {
    const memberList = document.getElementById('member-list');
    const generations = {};
    
    // 按世系分组
    familyData.forEach(member => {
        const gen = member.generationChinese || `${member.generation}世`;
        if (!generations[gen]) {
            generations[gen] = [];
        }
        generations[gen].push(member);
    });
    
    // 排序世系
    const sortedGens = Object.keys(generations).sort((a, b) => {
        // 提取世系数字
        const getGenerationNumber = (genStr) => {
            // 先尝试匹配数字
            const numMatch = genStr.match(/\d+/);
            if (numMatch) {
                return parseInt(numMatch[0]);
            }
            // 处理"廿世"等特殊情况
            if (genStr.includes('廿')) {
                return 20;
            }
            // 默认返回0
            return 0;
        };
        
        const genA = getGenerationNumber(a);
        const genB = getGenerationNumber(b);
        return genA - genB;
    });
    
    let html = '';
    sortedGens.forEach(gen => {
        const members = generations[gen].sort((a, b) => {
            if (!a.birthYear) return 1;
            if (!b.birthYear) return -1;
            return a.birthYear - b.birthYear;
        });
        
        const filteredMembers = searchTerm 
            ? members.filter(m => m.name.includes(searchTerm))
            : members;
        
        if (filteredMembers.length === 0) return;
        
        html += `
            <div class="generation-group" data-generation="${gen}">
                <div class="generation-header" onclick="toggleGeneration('${gen}')">
                    <span class="generation-title">${gen}</span>
                    <span class="generation-toggle">▼</span>
                </div>
                <div class="member-cards">
        `;
        
        filteredMembers.forEach(member => {
            const avatar = member.avatar 
                ? `<img src="${member.avatar}" alt="${member.name}">`
                : getInitials(member.name);
            
            const dates = formatDates(member);
            
            html += `
                <div class="member-card" onclick="selectMember('${member.id}')" data-member-id="${member.id}">
                    <div class="member-avatar">${avatar}</div>
                    <div class="member-info">
                        <div class="member-name">${member.name}</div>
                        <div class="member-generation">${member.generationChinese}</div>
                        <div class="member-dates">${dates}</div>
                    </div>
                </div>
            `;
        });
        
        html += '</div></div>';
    });
    
    memberList.innerHTML = html || '<div class="empty-state"><div class="empty-state-icon">📜</div><p>暂无成员数据</p></div>';
}

function getInitials(name) {
    return name.charAt(0);
}

function formatDates(member) {
    const birth = member.birthYear || '?';
    const death = member.deathYear || '?';
    return `${birth}-${death}`;
}

function toggleGeneration(gen) {
    const group = document.querySelector(`.generation-group[data-generation="${gen}"]`);
    group.classList.toggle('collapsed');
}

// 选择成员
function selectMember(memberId) {
    currentMember = familyData.find(m => m.id === memberId);
    if (!currentMember) return;
    
    // 高亮卡片
    document.querySelectorAll('.member-card').forEach(card => {
        card.classList.remove('highlighted');
    });
    const card = document.querySelector(`.member-card[data-member-id="${memberId}"]`);
    if (card) card.classList.add('highlighted');
    
    // 高亮树状图节点
    highlightTreeNode(memberId);
    
    // 显示详情弹窗
    showDetailModal(currentMember);
}

// 渲染家族树
function renderFamilyTree() {
    const chartDom = document.getElementById('family-tree');
    if (!chartInstance) {
        chartInstance = echarts.init(chartDom);
    }
    
    // 添加重置视图按钮
    const resetButton = document.getElementById('reset-tree-btn');
    if (!resetButton) {
        const button = document.createElement('button');
        button.id = 'reset-tree-btn';
        button.textContent = '重置视图';
        button.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            padding: 8px 16px;
            background-color: #F0E6D2;
            border: 2px solid #8B4513;
            border-radius: 8px;
            color: #8B4513;
            cursor: pointer;
            font-family: inherit;
            font-size: 0.9rem;
            z-index: 10;
        `;
        button.onclick = function() {
            if (chartInstance) {
                chartInstance.dispatchAction({
                    type: 'restore'
                });
            }
        };
        chartDom.parentNode.appendChild(button);
    }
    
    const treeData = buildTreeData();
    
    const option = {
        tooltip: {
            trigger: 'item',
            formatter: '{b}'
        },
        series: [
            {
                type: 'tree',
                data: [treeData],
                top: '5%',
                left: '20%',
                bottom: '5%',
                right: '20%',
                symbolSize: 7,
                edgeShape: 'curve',
                edgeForkPosition: '63%',
                initialTreeDepth: null, // 显示所有层级
                orient: 'vertical', // 垂直布局，根节点在顶部
                roam: true, // 开启漫游功能
                lineStyle: {
                    color: '#8B4513',
                    width: 2,
                    curveness: 0.5
                },
                label: {
                    position: 'bottom',
                    verticalAlign: 'middle',
                    align: 'center',
                    fontSize: 14,
                    color: '#333'
                },
                leaves: {
                    label: {
                        position: 'bottom',
                        verticalAlign: 'middle',
                        align: 'center'
                    }
                },
                expandAndCollapse: true,
                animationDuration: 550,
                animationDurationUpdate: 750
            }
        ]
    };
    
    chartInstance.setOption(option);
    
    chartInstance.on('click', function(params) {
        if (params.data && params.data.id) {
            selectMember(params.data.id);
        }
    });
    
    window.addEventListener('resize', function() {
        chartInstance.resize();
    });
}

function buildTreeData() {
    const rootMembers = familyData.filter(m => !m.fatherId);
    if (rootMembers.length === 0) {
        return { name: '始祖', children: [], id: 'root' };
    }
    
    const buildNode = (member) => {
        const children = familyData
            .filter(m => m.fatherId === member.id)
            .map(buildNode);
        
        return {
            name: `${member.name}\n${member.generationChinese}`,
            value: member.name,
            id: member.id,
            symbol: 'circle',
            symbolSize: 10,
            itemStyle: {
                color: '#8B4513'
            },
            children: children.length > 0 ? children : undefined
        };
    };
    
    if (rootMembers.length === 1) {
        return buildNode(rootMembers[0]);
    }
    
    return {
        name: '黄氏家族',
        children: rootMembers.map(buildNode),
        id: 'root'
    };
}

function highlightTreeNode(memberId) {
    if (!chartInstance) return;
    
    const option = chartInstance.getOption();
    chartInstance.dispatchAction({
        type: 'highlight',
        seriesIndex: 0,
        name: memberId
    });
}

// 显示详情弹窗
function showDetailModal(member) {
    const modal = document.getElementById('detail-modal');
    const modalName = document.getElementById('modal-name');
    const modalBody = modal.querySelector('.modal-body');
    
    modalName.textContent = member.name;
    
    const avatar = member.avatar 
        ? `<img src="${member.avatar}" alt="${member.name}">`
        : getInitials(member.name);
    
    modalBody.innerHTML = `
        <div class="avatar-edit" onclick="uploadAvatar()">${avatar}</div>
        <div class="detail-row">
            <span class="detail-label">姓名：</span>
            <span class="detail-value">${member.name}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">字号：</span>
            <span class="detail-value">${member.styleName || '无'}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">世系：</span>
            <span class="detail-value">${member.generationChinese}（第${member.generation}世）</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">生卒年：</span>
            <span class="detail-value">
                ${member.birthLunar || ''} ${member.birthYear ? `(${member.birthYear})` : ''} - 
                ${member.deathLunar || ''} ${member.deathYear ? `(${member.deathYear})` : ''}
            </span>
        </div>
        <div class="detail-row">
            <span class="detail-label">配偶：</span>
            <span class="detail-value">
                ${member.spouses && member.spouses.length > 0 
                    ? member.spouses.map(s => `${s.name}${s.birth ? `（${s.birth}-${s.death}）` : ''} ${s.note || ''}`).join('; ')
                    : '无'}
            </span>
        </div>
        <div class="detail-row">
            <span class="detail-label">子女：</span>
            <span class="detail-value">
                子：${member.children && member.children.sons ? member.children.sons.join('、') : '无'}；
                女：${member.children && member.children.daughters ? member.children.daughters.join('、') : '无'}
            </span>
        </div>
        ${member.adoption ? `
        <div class="detail-row">
            <span class="detail-label">过继：</span>
            <span class="detail-value">${member.adoption}</span>
        </div>
        ` : ''}
        <div class="detail-row">
            <span class="detail-label">生平简介：</span>
        </div>
        <div class="detail-value" style="margin-bottom: 20px; line-height: 1.8;">
            ${member.biography || '无'}
        </div>
    `;
    
    modal.classList.add('show');
    isEditMode = false;
    updateModalButtons();
}

function updateModalButtons() {
    const editBtn = document.getElementById('edit-btn');
    const saveBtn = document.getElementById('save-btn');
    
    if (isEditMode) {
        editBtn.style.display = 'none';
        saveBtn.style.display = 'inline-block';
    } else {
        editBtn.style.display = 'inline-block';
        saveBtn.style.display = 'none';
    }
}

// 事件监听器
function setupEventListeners() {
    // 搜索功能
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', (e) => {
        renderMemberList(e.target.value);
    });
    
    // 关闭弹窗
    document.querySelectorAll('.modal .close').forEach(close => {
        close.addEventListener('click', function() {
            this.closest('.modal').classList.remove('show');
        });
    });
    
    // 点击弹窗外部关闭
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.remove('show');
        }
    });
    
    // 编辑按钮
    document.getElementById('edit-btn').addEventListener('click', enableEditMode);
    
    // 保存按钮
    document.getElementById('save-btn').addEventListener('click', saveMemberChanges);
    
    // 删除按钮
    document.getElementById('delete-btn').addEventListener('click', () => {
        document.getElementById('confirm-modal').classList.add('show');
    });
    
    // 取消删除
    document.getElementById('cancel-delete-btn').addEventListener('click', () => {
        document.getElementById('confirm-modal').classList.remove('show');
    });
    
    // 确认删除
    document.getElementById('confirm-delete-btn').addEventListener('click', confirmDelete);
    
    // 添加成员按钮
    document.getElementById('add-member-btn').addEventListener('click', showAddModal);
    
    // 取消添加
    document.getElementById('cancel-add-btn').addEventListener('click', () => {
        document.getElementById('add-modal').classList.remove('show');
    });
    
    // 确认添加
    document.getElementById('confirm-add-btn').addEventListener('click', confirmAddMember);
    
    // 导出按钮
    document.getElementById('export-btn').addEventListener('click', exportData);
    
    // 导入按钮
    document.getElementById('import-btn').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    
    // 导入文件选择
    document.getElementById('import-file').addEventListener('change', importData);
}

// 编辑模式
function enableEditMode() {
    isEditMode = true;
    const modalBody = document.querySelector('#detail-modal .modal-body');
    
    modalBody.innerHTML = `
        <div class="avatar-edit" onclick="uploadAvatar()">
            ${currentMember.avatar ? `<img src="${currentMember.avatar}" alt="${currentMember.name}">` : getInitials(currentMember.name)}
        </div>
        <div class="form-group">
            <label>姓名</label>
            <input type="text" id="edit-name" value="${currentMember.name}">
        </div>
        <div class="form-group">
            <label>字号</label>
            <input type="text" id="edit-styleName" value="${currentMember.styleName || ''}">
        </div>
        <div class="form-group">
            <label>世系</label>
            <input type="number" id="edit-generation" value="${currentMember.generation}">
        </div>
        <div class="form-group">
            <label>世系中文</label>
            <input type="text" id="edit-generationChinese" value="${currentMember.generationChinese}">
        </div>
        <div class="form-group">
            <label>出生年份</label>
            <input type="number" id="edit-birthYear" value="${currentMember.birthYear || ''}">
        </div>
        <div class="form-group">
            <label>出生农历</label>
            <input type="text" id="edit-birthLunar" value="${currentMember.birthLunar || ''}">
        </div>
        <div class="form-group">
            <label>卒年份</label>
            <input type="number" id="edit-deathYear" value="${currentMember.deathYear || ''}">
        </div>
        <div class="form-group">
            <label>卒农历</label>
            <input type="text" id="edit-deathLunar" value="${currentMember.deathLunar || ''}">
        </div>
        <div class="form-group">
            <label>父亲 ID</label>
            <select id="edit-fatherId">
                <option value="">无</option>
                ${familyData.filter(m => m.id !== currentMember.id).map(m => 
                    `<option value="${m.id}" ${currentMember.fatherId === m.id ? 'selected' : ''}>${m.name}（${m.generationChinese}）</option>`
                ).join('')}
            </select>
        </div>
        <div class="form-group">
            <label>生平简介</label>
            <textarea id="edit-biography">${currentMember.biography || ''}</textarea>
        </div>
        <div class="form-group">
            <label>过继说明</label>
            <textarea id="edit-adoption">${currentMember.adoption || ''}</textarea>
        </div>
    `;
    
    updateModalButtons();
}

// 保存成员修改
async function saveMemberChanges() {
    currentMember.name = document.getElementById('edit-name').value;
    currentMember.styleName = document.getElementById('edit-styleName').value;
    currentMember.generation = parseInt(document.getElementById('edit-generation').value);
    currentMember.generationChinese = document.getElementById('edit-generationChinese').value;
    currentMember.birthYear = parseInt(document.getElementById('edit-birthYear').value) || null;
    currentMember.birthLunar = document.getElementById('edit-birthLunar').value;
    currentMember.deathYear = parseInt(document.getElementById('edit-deathYear').value) || null;
    currentMember.deathLunar = document.getElementById('edit-deathLunar').value;
    currentMember.fatherId = document.getElementById('edit-fatherId').value || null;
    currentMember.biography = document.getElementById('edit-biography').value;
    currentMember.adoption = document.getElementById('edit-adoption').value;
    
    const saveSuccess = await saveData();
    
    document.getElementById('detail-modal').classList.remove('show');
    renderMemberList();
    renderFamilyTree();
    
    if (saveSuccess) {
        alert('保存成功');
    }
}

// 确认删除
async function confirmDelete() {
    if (!currentMember) return;
    
    const memberId = currentMember.id;
    const memberIndex = familyData.findIndex(m => m.id === memberId);
    
    if (memberIndex > -1) {
        familyData.splice(memberIndex, 1);
        
        await deleteMember(currentMember.objectId);
        
        document.getElementById('confirm-modal').classList.remove('show');
        document.getElementById('detail-modal').classList.remove('show');
        
        renderMemberList();
        renderFamilyTree();
        
        alert('删除成功');
    }
}

// 显示添加弹窗
function showAddModal() {
    const modal = document.getElementById('add-modal');
    const modalBody = modal.querySelector('.modal-body');
    
    modalBody.innerHTML = `
        <div class="form-group">
            <label>姓名 *</label>
            <input type="text" id="add-name" required>
        </div>
        <div class="form-group">
            <label>字号</label>
            <input type="text" id="add-styleName">
        </div>
        <div class="form-group">
            <label>世系 *</label>
            <input type="number" id="add-generation" required>
        </div>
        <div class="form-group">
            <label>世系中文</label>
            <input type="text" id="add-generationChinese">
        </div>
        <div class="form-group">
            <label>出生年份</label>
            <input type="number" id="add-birthYear">
        </div>
        <div class="form-group">
            <label>父亲</label>
            <select id="add-fatherId">
                <option value="">无</option>
                ${familyData.map(m => 
                    `<option value="${m.id}">${m.name}（${m.generationChinese}）</option>`
                ).join('')}
            </select>
        </div>
        <div class="form-group">
            <label>生平简介</label>
            <textarea id="add-biography"></textarea>
        </div>
    `;
    
    modal.classList.add('show');
}

// 确认添加成员
async function confirmAddMember() {
    const name = document.getElementById('add-name').value;
    if (!name) {
        alert('请填写姓名');
        return;
    }
    
    const newMember = {
        id: Date.now().toString(),
        name: name,
        styleName: document.getElementById('add-styleName').value,
        generation: parseInt(document.getElementById('add-generation').value),
        generationChinese: document.getElementById('add-generationChinese').value || `${document.getElementById('add-generation').value}世`,
        birthYear: parseInt(document.getElementById('add-birthYear').value) || null,
        fatherId: document.getElementById('add-fatherId').value || null,
        biography: document.getElementById('add-biography').value,
        spouses: [],
        children: { sons: [], daughters: [] },
        adoption: '',
        avatar: ''
    };
    
    familyData.push(newMember);
    const saveSuccess = await saveData();
    
    document.getElementById('add-modal').classList.remove('show');
    renderMemberList();
    renderFamilyTree();
    
    if (saveSuccess) {
        alert('添加成功');
    }
}

// 上传头像
function uploadAvatar() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (event) => {
            const base64 = event.target.result;
            
            if (base64.length > 200 * 1024) {
                alert('图片大小请控制在 200KB 以内');
                return;
            }
            
            if (isEditMode) {
                currentMember.avatar = base64;
                const avatarDiv = document.querySelector('.avatar-edit');
                avatarDiv.innerHTML = `<img src="${base64}" alt="${currentMember.name}">`;
            } else {
                currentMember.avatar = base64;
                await saveData();
                showDetailModal(currentMember);
                renderMemberList();
            }
        };
        reader.readAsDataURL(file);
    };
    
    input.click();
}

// 导出数据
function exportData() {
    const dataStr = JSON.stringify(familyData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `黄氏族谱_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// 导入数据
async function importData(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!confirm('导入数据将覆盖当前所有数据，确定继续吗？')) {
        return;
    }
    
    showLoading('导入数据中...');
    
    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            if (Array.isArray(importedData)) {
                // 备份当前数据
                const backupData = [...familyData];
                
                // 替换数据
                familyData = importedData;
                
                // 保存到云端
                const saveSuccess = await saveData();
                
                if (saveSuccess) {
                    renderMemberList();
                    renderFamilyTree();
                    alert('导入成功');
                } else {
                    // 保存失败，回滚数据
                    familyData = backupData;
                    renderMemberList();
                    renderFamilyTree();
                    showError('导入失败：云端保存失败，请检查网络或配置');
                }
            } else {
                showError('数据格式错误：请确保是有效的 JSON 数组');
            }
        } catch (error) {
            console.error('文件解析失败:', error);
            showError('文件解析失败：请确保文件是有效的 JSON 格式');
        } finally {
            hideLoading();
        }
    };
    reader.readAsText(file);
    
    e.target.value = '';
}
