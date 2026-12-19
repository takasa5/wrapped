# wrapped

1 年のまとめ（縦長のストーリー形式、1 枚の `index.html`）。GitHub Pages で `main` の `/`（root）をそのまま公開している。毎年作り直す。

## 作り方

1. 下の「データの集め方」で `data/<年>/` に 7 つのファイルをそろえる（`data/` は `.gitignore` 済み。コミットしない）
2. `node tools/build.mjs <年> data/<年> index.html`
3. ブラウザで 1 枚ずつ見る（`index.html?s=<番号>` でその番号のスライドから始まる。0 が表紙）
4. `index.html` だけをコミットして push する

文言や構図は `tools/build.mjs` に直接書いてある。テーマごとに色と構図を変える（家 = 青と黄のドーナツ、遠出 = ライムに写真、寝た夜 = 月、寝られなかった夜 = 同じ位置に太陽、ライブ = 黒とマゼンタ、映画 = 赤黒に最高評価のポスターと流れるフィルム、本 = 生成りに表紙を全部）。各スライドの右下には、my room でそのデータを出しているパネルへのリンク（`https://takasa5.github.io/my_room/?item=<id>`）を付ける。窓が `window`（Swarm）、時計が `clock`（睡眠）、オーディオが `audio`（ライブ）、ポスターが `poster`（Filmarks）、本棚が `books`（ブクログ）。

## データの集め方

| ファイル | 中身 | 取り方 |
| --- | --- | --- |
| `sleep.js` | 睡眠（1 晩ごとの入眠・起床・睡眠時間） | my_room の `scripts/fetch/sleep.ts` を、書き出し先だけ変えて週数を 51 にして動かす。トークンは手元の `my_google_health/.env` の `GOOGLE_*`。記録は 2026-05-26 から |
| `lives.json` | `{ lives: [["MM.DD", 公演名, 会場], ...], top: [[アーティスト, 回数], ...] }` | Notion のライブ履歴（データソース `collection://3b83cdf7-c025-4d48-ae56-0f3baef5e50d`）の、その年の行。Notion の connector で取る。`top` は Artists を数えて手で書く |
| `swarm.json` | 家にいた日・近所だけの日・一番遠く | 下の Swarm の手順 |
| `films.json` | `[{ date: "MM.DD", title, score, image }]` | Filmarks（ユーザー `tks5`）のマーク。一覧（`/users/tks5?page=N`）のカードの `#mark-<id>` から `/movies/<作品>/reviews/<id>` を開くと、`c-media__date` にマークした日がある（感想なしのマークも開ける）。ポスターは一覧のカードの画像（`fitpad/300/420`）。一番点の高いものが大きく出る |
| `books.json` | `[{ date: "MM.DD", title, author, image }]` | ブクログ（`takasa5`）の「読み終わった」を読了日順で開き、その年の分。表紙は本棚の画像 |
| `extra.json` | `{ zoo: { visits: [["MM.DD", 場所], ...], photos: [[ファイル名, 動物, 場所, ポラロイドに手書きで入れる英字], ...] }, baking: { count, items: [["MM.DD", ファイル名, 手書きの英字], ...] } }` | 動物園・水族館は Swarm のチェックインのカテゴリ（Zoo / 動物園 / Aquarium / 水族館）から日ごとに拾い、場所の名前を手でそろえる。ベイキングは本人に Google フォトで数えて、写真と日付をもらう（API では読めない。天板に丸く並ぶので正方形に切り抜く）。`photos` の写真（4 枚まで）は本人にもらい、正方形に切り抜いて EXIF を落とし（ポラロイド風に並ぶ）、`data/<年>/` に置く |
| `photo.jpg` | 一番遠くのスライドの写真 | 本人にもらう。縦長に切り抜き、EXIF（位置情報）を落として保存する。人が写り込んでいないか目で確かめる |

### Swarm（家にいた日・一番遠く）

Foursquare のトークンは my_room の Secret（`FOURSQUARE_TOKEN`）にしかない。手元に持ってこず、暗号化して取り出す。

1. 手元で鍵を作る: `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out priv.pem && openssl pkey -in priv.pem -pubout -out pub.pem`（`priv.pem` はどこにもコミットしない）
2. `tools/swarm-export.yml` の `BRANCH`・`YEAR`・`PASTE_PUBLIC_KEY_HERE` を埋めて、my_room の作業用ブランチに `.github/workflows/` として置き、push する（PR は出さない）。`actions.lock` には足さない
3. ジョブのログを取り、`tools/decrypt.sh log.txt priv.pem checkins.json` で復号する
4. `WRAPPED_HOME_CITY=<住んでいる市区町村> python3 -I tools/swarm-stats.py <年> <最後の日> checkins.json data/<年>/swarm.json`。`far.note` は手で書く
5. 後片付け: my_room の実行ログを消し（`gh api -X DELETE repos/takasa5/my_room/actions/runs/<id>`）、作業用ブランチを main と同じ中身に戻す

数え方:
* 家にいた日 = チェックインが 1 件もなかった日。チェックインしなかった外出も混ざるので、実際より多めに出る
* 近所だけ = その日のチェックインがすべて家から 2 km 以内だった日
* 家の位置は、住んでいる市区町村でのチェックインの中心で代わりにする。一番遠くは、そこからの直線距離

## 公開してよいもの・いけないもの

公開リポジトリと公開ページなので、出すのは集計した数字・日付・行った場所の名前・ライブの一覧・写真まで。
* 住んでいる市区町村、家の座標、日ごとの在宅の記録（`homeFlags`）は、ページにもコミットにも出さない
* `data/`、秘密鍵、トークン、復号したチェックインはコミットしない
* 写真は EXIF を落としてから埋め込む
* ポスターと表紙は埋め込まず、Filmarks・ブクログの画像を直接参照する（my room と同じ）

この環境（クラウド）からは Filmarks・ブクログ・github.io に繋がらないので、ページを読むのも、できたページの見た目を確かめるのも、Mac の Claude のブラウザでやる
