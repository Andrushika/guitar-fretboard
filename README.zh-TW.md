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

## 可以做什麼

| 模式 | 做什麼 |
|---|---|
| **Show** | 整個指板的每一個音。音名、升降音、聲音都可以開關；把音名關掉之後，點哪一格就只顯示那一格，拿來自己默背剛好。 |
| **Test** | 選好要考的弦和格數範圍，看位置答音名，或是看音名在指定的弦上找位置。 |

幾個讓練習比較記得住的設計：

- **答錯的會再考。** 答錯的音，隔兩題之後會再出現一次。
- **速度也算數。** 同一個位置要又快又對地答對三次，才會變成綠色。
- **教你怎麼推。** 答錯的時候，會從最近的空弦或第 12 格一格一格推給你看，例如上圖的 `D12 C10 B9 A7`。

手機、電腦都能用，沒有網路也能開；加到主畫面之後，用起來就跟一般 App 一樣！練習紀錄只存在你的瀏覽器裡。

## 自己跑起來

```sh
npm install
npm run dev
```

| 指令 | 做什麼 |
|---|---|
| `npm test` | 跑單元測試（音名計算和出題邏輯） |
| `npm run build` | 型別檢查並建置到 `dist/` |
| `npm run shots` | 用手機和電腦的尺寸把建置好的 App 點過一輪，並存下截圖 |

## 怎麼做的

React、TypeScript 和 Vite，沒有後端。練習紀錄存在 `localStorage`，再透過 service worker 快取整個 App，所以離線也打得開。每次 push 到 `main`，[GitHub Actions](.github/workflows/deploy.yml) 會自動跑測試、建置，然後發佈到 [bits.andrushika.com/fretboard](https://bits.andrushika.com/fretboard/)。

## 授權

MIT，詳見 [LICENSE](LICENSE)。
