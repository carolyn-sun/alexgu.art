# alexgu.art

[中文](#中文) | [English](#english)

---

## English

This is the source code for [alexgu.art](https://alexgu.art), a premium photography archive built with **Astro 7**, **React**, and **Framer Motion**. It is optimized for high-performance visual storytelling, featuring automated EXIF extraction and cinematic animations.

### Tech Stack

- **Framework**: [Astro](https://astro.build/) (Static Site Generation)
- **Styling**: Tailwind CSS + Custom Design System
- **Animation**: [Framer Motion](https://www.framer.com/motion/)
- **Storage**: Cloudflare R2 (Photos) / Cloudflare Pages (Hosting)

### Prerequisites

- **Node.js**: v26.13.1 or later
- **Cloudflare Wrangler**: For R2 sync
- **RClone**: For R2 sync

### Optimized Workflow

1. **Add Photos**: Create a new folder in `docs/` (e.g., `docs/my-trip/`) and drop your high-res photos there.
   - **Recommendation**: Use `jpeg` format. `tiff` files are too large for web delivery, and `heic` compatibility is limited.
2. **Process Everything**:

   ```bash
   npm run process
   ```

   This one-stop command automates the entire workflow:
   - **Filename Fixing**: Removes spaces and special characters.
   - **EXIF Extraction**: Generates metadata JSON files for each photo.
   - **Previews**: Creates a JPEG up to 3000px wide (`_lq.jpeg`) for the lightbox. Existing previews are preserved. Astro generates 960px and 1800px WebP variants for covers and gallery pages at build time, without upscaling. Full-resolution images load on request from R2.
   - **MDX Auto-generation**: Creates `index.mdx` gallery pages for new folders.
   - **R2 Sync (RClone/Wrangler)**: Uploads high-res photos to Cloudflare and cleans up local storage.

3. **Edit Content**: Open the auto-generated `index.mdx` in your folder to add captions or custom text. The site automatically detects it for the "Selected Series".
   - Standard Markdown `![Image Title](./filename)` renders the `<Photo />` component with EXIF metadata.
   - Use `:::note` for callouts.
4. **Deploy**:

   ```bash
   npm run build
   ```

   Followed by a `git push` to trigger the automated build on Cloudflare Pages.

### License

- **Source Code**: Licensed under the [MIT License](./LICENSE).
- **Photography & Written Content**: All original photographs (including `docs/**/*_lq.jpeg` previews and Cloudflare R2 originals) and written essays (`docs/**/*.mdx`) are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (see [docs/LICENSE.md](./docs/LICENSE.md)). Third-party artworks, exhibitions, and trademarks depicted in photographs remain the property of their respective owners.
- **Third-Party Software & Fonts**: Full copyright notices and license texts (including MIT and SIL OFL 1.1 for Montserrat and Saira) are published at [`/THIRD-PARTY-LICENSES.txt`](https://alexgu.art/THIRD-PARTY-LICENSES.txt).

---

## 中文

[Alexander Gu](https://github.com/gjc1202) 的摄影作品集与数字存档。基于 **Astro 7** 构建，追求极致的视觉体验与呈现。

### 技术栈

- **框架**: Astro (SSG 静态生成)
- **样式**: Tailwind CSS + 自定义精细设计系统
- **动画**: Framer Motion
- **存储**: Cloudflare R2 (照片) / Cloudflare Pages (托管)

### 简化工作流

1. **新增作品**: 在 `docs/` 下创建文件夹（如 `docs/shanghai-streets/`），放入原始照片。
   - **建议**: 推荐使用 `jpeg` 格式。
2. **一键处理**:

   ```bash
   npm run process
   ```

   该环境自动化处理以下 6 个步骤：
   - **名称修正**: 移除路径中的空格与特殊字符。
   - **EXIF 提取**: 自动生成每张照片的元数据 JSON 文件。
   - **预览图生成**：为灯箱生成宽度不超过 3000px 的 JPEG（`_lq.jpeg`），保留已有预览图。Astro 在构建时为封面和相册正文生成 960px、1800px 两档 WebP，不放大小图。用户主动选择后才从 R2 加载原图。
   - **MDX 自动生成**: 为新文件夹自动补全 `index.mdx` 页面。
   - **R2 同步 (RClone)**: 自动上传原图至云端并清理本地冗余。

3. **内容润色**: 编辑自动生成的 `index.mdx`。
   - 首页会自动识别并添加至 "Selected Series"。
   - 基础 Markdown 语法 `![图片说明](./图片名称)` 即可自动解析 EXIF 数据。
4. **发布**:

   ```bash
   npm run build && git push
   ```

   推送代码后，Cloudflare Pages 将自动构建并发布。

### 原图保护

原图放在 `docs/相册名/`，文件名使用字母、数字、空格、下划线或连字符，保留 `_lq.jpeg` 给预览图。原图默认不加入 Git。请将生成的预览图与 JSON 和 MDX 一起提交。处理器会拒绝同名冲突、来源不明的旧元数据和已修改的同名原图。重新导出照片时请使用新名称，保留原有手工说明。生成失败时不会启动上传。

同步会下载远端对象比对内容，只有完全一致才删除本地原图。请预留单张原图大小的临时磁盘空间，并独立保留备份。已安装 rclone 时同步失败会直接停止，避免切换工具覆盖远端对象。

### 许可协议

- **网站源代码**：采用 [MIT 协议](./LICENSE) 开源。
- **摄影作品与图文内容**：`docs/` 中的摄影预览图、文字内容以及 Cloudflare R2 中的原图均采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 协议授权（详见 [docs/LICENSE.md](./docs/LICENSE.md)）。照片中出现的第三方艺术展品与商标，其权利归原权利人所有。
- **第三方开源组件与字体**：本站打包分发的第三方组件及自托管字体（含 Montserrat、Saira 的完整 SIL OFL 1.1 许可正文）详见 [`/THIRD-PARTY-LICENSES.txt`](https://alexgu.art/THIRD-PARTY-LICENSES.txt)。
