<p align="center">
  <img src="public/icons/icon.svg" width="84" alt="Fretboard 圖示">
</p>

<h1 align="center">Fretboard</h1>

<p align="center">
  把吉他指板上的每個音背起來，再考自己，考到全部記住為止！<br>
  <a href="https://bits.andrushika.com/fretboard/"><b>打開 App</b></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>繁體中文</b></p>

<p align="center">
  <a href="https://github.com/Andrushika/guitar-fretboard/actions/workflows/deploy.yml"><img src="https://github.com/Andrushika/guitar-fretboard/actions/workflows/deploy.yml/badge.svg" alt="部署狀態"></a>
  <img src="https://img.shields.io/badge/works-offline-2f8a55" alt="可離線使用">
  <img src="https://img.shields.io/badge/TypeScript-React-3178c6" alt="TypeScript 與 React">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2f8a55" alt="MIT License"></a>
</p>

<p align="center">
  <img src="docs/images/show.png" width="31%" alt="Show：整個指板的每一個音">
  <img src="docs/images/test.png" width="31%" alt="Test：選要考的弦和格數">
  <img src="docs/images/question.png" width="31%" alt="答錯時，會一格一格推給你看">
</p>

## 功能

| 模式 | 說明 |
|---|---|
| **Show** | 顯示整個指板的音名，音名、升降音、聲音都能開關。關掉音名時，點一格只顯示那一格。 |
| **Test** | 選擇要考的弦和格數範圍，看位置答音名，或看音名找位置。 |

練習設計：

- **答錯會再考**：答錯的音隔兩題後再出現。
- **速度也算**：同一個位置要快速答對三次，才算熟練。
- **提示推法**：答錯時，從最近的空弦或第 12 格推到答案，例如 `D12 C10 B9 A7`。

支援手機和電腦，可離線使用，也能加到主畫面。練習紀錄只存在瀏覽器裡。

## 在本機執行

```sh
npm install
npm run dev
```

| 指令 | 說明 |
|---|---|
| `npm test` | 單元測試（音名計算、出題邏輯） |
| `npm run build` | 型別檢查並建置到 `dist/` |
| `npm run shots` | 用手機和電腦尺寸操作建置後的 App 並存下截圖 |

## 技術架構

React、TypeScript、Vite，沒有後端。練習紀錄存在 `localStorage`，service worker 負責離線快取。push 到 `main` 後，[GitHub Actions](.github/workflows/deploy.yml) 會測試、建置並發佈到 [bits.andrushika.com/fretboard](https://bits.andrushika.com/fretboard/)。

## 授權

MIT，詳見 [LICENSE](LICENSE)。
