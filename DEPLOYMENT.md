# 黄氏族谱网站部署指南

## 文件清单

项目包含以下文件：

- `index.html` - 主页面
- `styles.css` - 样式表（中式典雅风格）
- `script.js` - JavaScript 逻辑（数据管理、树状图、交互）
- `sample-data.json` - 示例数据（廿世至廿五世）
- `README.md` - 项目说明
- `DEPLOYMENT.md` - 本部署指南

## 部署方案

### 方案一：GitHub Pages（推荐，免费）

#### 步骤：

1. **创建 GitHub 账号**
   - 访问 https://github.com/
   - 注册账号

2. **创建仓库**
   - 点击右上角 "+" → "New repository"
   - 仓库名：huang-family-tree（或其他名称）
   - 选择"Public"或"Private"（家族内部使用建议 Private）
   - 点击"Create repository"

3. **上传文件**
   - 点击"uploading an existing file"
   - 将所有文件拖拽上传
   - 点击"Commit changes"

4. **启用 GitHub Pages**
   - 进入仓库"Settings"
   - 左侧菜单选择"Pages"
   - Source 选择"main branch"
   - 点击"Save"
   - 等待几分钟，网站将发布在：`https://你的用户名.github.io/仓库名/`

5. **配置云端存储**
   - 按照 README.md 中的说明配置 LeanCloud
   - 修改 `script.js` 中的 `API_CONFIG`

### 方案二：Vercel（免费，自动部署）

#### 步骤：

1. **访问 Vercel**
   - https://vercel.com/

2. **注册/登录**
   - 可以使用 GitHub 账号直接登录

3. **导入项目**
   - 点击"Add New Project"
   - 选择"Import Git Repository"
   - 选择你的 GitHub 仓库
   - 点击"Import"

4. **部署**
   - 保持默认设置
   - 点击"Deploy"
   - 部署完成后会获得一个网址：`https://你的项目名.vercel.app/`

5. **自动更新**
   - 每次推送到 GitHub 仓库，Vercel 会自动重新部署

### 方案三：Netlify（免费，拖拽部署）

#### 步骤：

1. **访问 Netlify**
   - https://www.netlify.com/

2. **注册/登录**
   - 可以使用 GitHub 账号登录

3. **创建站点**
   - 点击"Add new site" → "Deploy manually"
   - 将所有文件压缩成 ZIP 包
   - 拖拽 ZIP 包到上传区域
   - 等待部署完成

4. **自定义域名（可选）**
   - 在"Site settings" → "Domain management"
   - 可以添加自定义域名

### 方案四：Cloudflare Pages（免费，速度快）

#### 步骤：

1. **访问 Cloudflare**
   - https://pages.cloudflare.com/

2. **注册/登录**
   - 注册 Cloudflare 账号

3. **连接 GitHub**
   - 点击"Create a project"
   - 连接 GitHub 账号
   - 选择仓库

4. **部署**
   - 保持默认设置
   - 点击"Deploy"

## 云端数据配置（必须）

要实现多人协作和云端数据存储，需要配置后端服务。

### 使用 LeanCloud（推荐）

1. **注册 LeanCloud**
   - 访问 https://leancloud.cn/
   - 注册账号（需要手机号验证）

2. **创建应用**
   - 登录控制台
   - 点击"创建应用"
   - 应用名称：黄氏族谱
   - 选择"开发版"（免费版：10GB 存储，30GB 流量/月）
   - 点击"创建"

3. **创建数据类**
   - 在应用中点击"创建 Class"
   - 类名：`FamilyMembers`
   - 权限设置：
     - `read`: 公开（Public）
     - `write`: 需要密钥

4. **获取密钥**
   - 进入应用"设置" → "应用 Key"
   - 记录：
     - App ID
     - App Key

5. **配置前端**
   - 打开 `script.js`
   - 修改第 12-16 行：

```javascript
const API_CONFIG = {
    appId: '你的 App ID',
    appKey: '你的 App Key',
    serverURL: 'https://你的 App ID.lc-cn-n1-shared.com'
};
```

6. **初始化数据**
   - 部署网站后，访问网站
   - 点击"导入 JSON"
   - 选择 `sample-data.json` 文件
   - 确认导入

### 其他 BaaS 选项

如果 LeanCloud 不可用，可以考虑：

- **Firebase** (https://firebase.google.com/)
- **Supabase** (https://supabase.com/)
- **Back4App** (https://www.back4app.com/)

需要相应修改 `script.js` 中的 API 调用代码。

## 自定义配置

### 修改字辈诗

编辑 `index.html` 第 14 行：

```html
<p class="generation-poem">祖德高厚 伦纪肇修 兆生本立 教善材诸</p>
```

### 修改家族堂号

编辑 `styles.css` 第 48-58 行：

```css
.header::after {
    content: '江夏堂';  /* 修改这里 */
    /* ... */
}
```

### 修改主题颜色

编辑 `styles.css` 中的颜色值：

```css
/* 宣纸背景色 */
body {
    background-color: #F7F4E9;
}

/* 卡片背景色 */
.member-card {
    background-color: #FFFAF2;
}

/* 主色调（棕色） */
.header h1 {
    color: #8B4513;
}
```

### 添加更多示例数据

编辑 `sample-data.json`，按照现有格式添加更多成员。

## 访问控制（可选）

### 添加简单密码保护

如果希望限制访问，可以在 `index.html` 的 `<script>` 标签前添加：

```html
<script>
    // 简单密码保护
    const password = prompt('请输入访问密码：');
    if (password !== '123456') {  // 修改为你的密码
        document.body.innerHTML = '<h1 style="text-align:center;padding:50px;">访问被拒绝</h1>';
    }
</script>
```

**注意**: 这只是前端保护，不适合高度敏感的数据。

## 数据备份

### 定期导出

1. 访问网站
2. 点击"导出 JSON"
3. 保存文件到安全位置

### 自动备份（高级）

可以使用 LeanCloud 的云函数定期导出数据并发送到邮箱。

## 故障排查

### 网站无法访问

- 检查部署是否成功
- 确认文件路径正确
- 清除浏览器缓存

### 数据无法保存

- 检查 LeanCloud 配置是否正确
- 确认网络连接
- 查看浏览器控制台错误信息

### 树状图不显示

- 检查 ECharts CDN 是否可访问
- 确认数据格式正确
- 查看浏览器控制台错误

## 维护建议

1. **定期备份**: 每月导出一次数据
2. **权限管理**: 只让可信赖的家族成员编辑
3. **数据审核**: 新增数据后及时检查
4. **更新通知**: 建立家族群通知重要更新

## 联系支持

- ECharts 文档：https://echarts.apache.org/zh/index.html
- LeanCloud 文档：https://leancloud.cn/docs/
- GitHub Pages 文档：https://pages.github.com/

---

**江西修水马坳鲍源黄氏族谱**  
江夏堂 敬立
