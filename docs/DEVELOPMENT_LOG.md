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
