# 문과의 이과침공

단어 카드로 문장을 조립하면 그 글자가 날아가는 2D 로그라이크 액션 게임이에요. 국어 문법에 맞는 문장만 발사돼요.

하는 곳: https://mathgame.texaschess.kr

이과의 문과침공(YuAn_Games)에서 영감을 받은 별개의 게임이에요. 원작의 그림, 소리, 코드는 쓰지 않았어요.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 화면에 있는 글자와 버튼 |
| `style.css` | 색, 크기, 자리 |
| `js/rules.js` | 카드, 문법, 피해, 탄알, 적, 방. 화면 없이도 돌아가는 규칙 |
| `js/draw.js` | 낙서풍 그림 |
| `js/sound.js` | 연필과 분필 소리 |
| `js/game.js` | 화면 바꾸기, 버튼, 한 판의 흐름 |
| `tests/` | 버그가 없는지 확인하는 검사 |

카드의 피해는 `js/rules.js`의 1번, 방과 적은 4번에서 고칠 수 있어요.

## 검사하기

```
node --test "tests/*.test.js"
python3 tests/play.py
python3 tests/phone.py
```

아래 두 개는 Playwright와 크롬이 필요해요.
