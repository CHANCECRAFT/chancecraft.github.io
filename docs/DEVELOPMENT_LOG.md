# V3.0 開發紀錄
## 2026-11-30｜啟動與資格規則調查
- 讀取 main 與開發分支 Git refs，兩者起點均為 76f75698567ca6be5b9665dd2bddbe9d2ec0aced。
- 查詢最近五筆 Actions，TDX connection test 已成功：https://github.com/CHANCECRAFT/chancecraft.github.io/actions/runs/46289804389
- 查詢官方月票資料：
  - https://web.i-pass.com.tw/Page/SouthRegion ：實體399票包含高雄境內臺鐵，QR 票不含臺鐵；小黃公車及幸福巴士屬公車。
  - https://www.tbkc.gov.tw/Service/PublicTransport/gogo123?id=cb7f57d2-317a-4172-8a92-d01491de5057 ：399包含快線、JOY、小黃公車，不含雙層巴士。
  - https://tip.railway.gov.tw/tra-tip-web/tip/tip00C/tipC21/view?proCode=8ae4cac3889508e701889af6ea7904e7&subCode=8ae4cac3889508e701889af88e7804fa ：臺鐵適用站與車種須依官方表核對。
- 設計決策：資料擷取與月票資格分離；公車路線須先核對再納入站點；未知資格不納入正式候選池。YouBike 不在本企劃八類抽籤範圍。
- 操作：以 GitHub API 讀取 refs、Actions，並透過 create_file 在開發分支建立本紀錄。未修改 main，未部署。
- 待辦：逐路線核對、API 路徑及欄位驗證、擷取程式、資料驗證、網站整合、測試與交接手冊。此輪未執行新增程式測試，不宣稱完成。
- 發布門檻：使用者明確批准前不得合併 main 或正式部署。

## 2026-11-30 05:57（台灣時間）｜驗證流程與審查入口
- 查詢 refs：main 仍為 76f75698567ca6be5b9665dd2bddbe9d2ec0aced；開發分支起點為 1f791463cd03eca1257e53d663c49f6f4889e7f1。最近 Actions 中 TDX 測試成功。
- 補記已核對的前次提交：cc46287c1d404175262b31920899879cb0f80e46 建立 station_validation.py；1f791463cd03eca1257e53d663c49f6f4889e7f1 建立 test_station_validation.py。兩者均已讀取原始碼；區域座標僅粗略矩形，尚非高雄行政界線。
- 新增 .github/workflows/v3-validation.yml，使用唯讀權限，開發分支 push 或 PR 時執行 `python3 -m unittest discover -s scripts -p 'test_*.py' -v`。提交：https://github.com/CHANCECRAFT/chancecraft.github.io/commit/63d6fb1f147cdfc9d8037084617dd6fc90036467
- 建立草稿 PR：https://github.com/CHANCECRAFT/chancecraft.github.io/pull/1 。未合併、未部署。
- 本輪未新增官方來源；沿用先前紀錄的官方來源，尚待逐路線核對。CI 結果尚待查詢，不宣稱通過。資料擷取、更新及網站整合仍未完成。

## 2026-11-30 06:54｜CI 結果與 API 探測工具
- main 仍為 76f75698567ca6be5b9665dd2bddbe9d2ec0aced；開發分支起點 ee3d5014c55e98486beed06dc9a8b31364234f9d。
- 四次 V3 station validation 均成功，最新：https://github.com/CHANCECRAFT/chancecraft.github.io/actions/runs/46315014017 。僅證明既有單元測試通過，不代表真實站點資格已核實。
- 查閱 https://tdx.transportdata.tw/api-service/swagger 及 https://tdx.transportdata.tw/data-provide 。基礎服務有用量計點，未確認剩餘免費額度前不擴大呼叫或購買服務。
- 新增 scripts/tdx_probe.py：https://github.com/CHANCECRAFT/chancecraft.github.io/commit/d8189b2b1ca26057e6599fed6428c527db1ae789 。使用 OAuth、每端點最多五筆樣本、30秒逾時、只輸出欄位名稱及狀態；不輸出權杖、不寫入正式候選池。除已驗證的市區公車 Stop 外，其餘路徑均待實測。指令 python3 scripts/tdx_probe.py --probe（須在有 Secrets 的安全環境）。本輪未執行探測。
- 尚缺公路客運、渡輪、特殊公車分類、逐路線資格、完整下載與更新、前端整合、交接手冊。未合併或部署。


## 2026-11-30 07:16 後（台灣時間）— 使用者提供月票路線表
直接閱讀十張 MenGo 截圖 IMG_3817–3826，轉錄業者、路線及固定／預約分類，共204個表列項目至 `data/tpass-route-reference.json`，提交 0e13fcbf5c3668f4fea243c756e781bef1d6141c。來源原始網址與版本尚待核對；幸福巴士表未完整截取，不能將服務區域視為站點。保留8037、8050排除規則與8503/8504改號備註。下一步以業者及路線對應 TDX RouteUID/SubRouteUID 與站序，確認合併標示、代駛及重疊分類。此次未執行資料擷取或測試，未修改 main 或部署。


### 補充：幸福巴士2.0
依使用者補充 IMG_3827–3828，連同 IMG_3826 轉錄八個GO服務區域至路線參考 JSON，提交 de44b3481ffaaaaa8583442ec21e3dff80dc984c。服務區域不得直接作為抽籤站點；茂林GO涉及高樹，跨行政區站點需核對月票資格與專案地理範圍。未執行站點擷取或測試，未部署。


## 2026-11-30｜攝影、多語及資料探測
- studio.js 初版 96eb51af16ddc01af62bd90783cb5172cc657fe7，網站整合 2432e01dac244366c9148441ac4763db687c48e5；Canvas 本機處理，六款初版、三尺寸、JPEG/PNG、系統分享及複製。尚未手機驗收。
- i18n.js 517201806b06bdd99c9419f3cae9edffd8852a98，整合 c5473a9f3d925b8bf150161b5714a0da01e40027；四語字典、本機偏好、攝影連動，動態提示仍待補齊。
- 新增 TDX 探測 workflow e284ca9c61ec2d786addcc3582b0a9766d1b780f，使用既有 Secrets，六端點各五筆，僅輸出欄位及狀態，不發布資料。
- CI 新增 node --check studio.js 及 i18n.js，提交 6a03dc81615d4c85064d03ca0ccb82418b2fe39c。語法測試不等同瀏覽器驗收。
- 使用者已批准驗收後正式發布；本輪尚未合併。待確認 Actions 結果、正式候選池、更新備援及手機測試。


## 2026-11-30｜TDX 限流與免費額度
- 初次探測 46327067471：五端點成功，輕軌 HTTP 429。修正 7e20ba9592cba04aea5f6c9047017a4c74a5c350：間隔15秒、429最多重試一次、持續限流停止。再次探測 46327435480 已成功。
- 使用者確認每月僅3點、每日01:00結算前日用量。新增 data/tdx-budget-policy.json 作為開發限制；不得購買點數。每日04:00查核，完整下載須確認異動及剩餘額度；未確認前禁止自動完整下載。此設定尚待接入更新程式，不代表已能自動讀取帳戶餘額。


## 2026-11-30｜整合階段
- 離線建置 b869be42f0dbb922fbaefc65ac3ebe5083410a26；測試 904b20f3940d1116c29d8c4c5adb9c4cff22cc30。
- 八類前端 2001d2c2b73fb55be7cf9f238c694d2fecfb579b：讀取 data/stations.json，缺檔停用抽籤，不使用示範資料。
- 多語言 e2cdfe7a6f52a6b245e631660bb3ccd856c89baa；攝影選填與分享備援 a9837998e9cf6eca458d4ad4d342554f7c3fe875。
- 未確認結算額度，本輪無 TDX 完整下載；正式站點 JSON 尚缺，未完成瀏覽器驗收，禁止合併正式版。每日自動更新依使用者指示暫緩。


## 瀏覽器驗收
- CI 新增 Chromium Playwright f09fc96ec4f11d8da223ec90b0a630fc1238a7a6；測試 020afc8655a1eb9962c9223d715dcaab1bf5e838。
- 390×844 viewport，攔截站點資料以測試 fixture 驗證抽籤、紀錄、四語、圖片尺寸與 JPEG 下載。非真實 iPhone Safari 驗收，不代表正式站點已核實。無 TDX 請求。
