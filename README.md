# 문과의 이과침공

단어 카드로 문장을 조립하면 그 글자가 날아가는 2D 로그라이크 액션 게임이에요. 국어 문법에 맞는 문장만 발사돼요.

수학관부터 학장실까지 여섯 곳, 방 서른한 개, 보스 여섯 명이 있어요. 보스를 이기면 다음 곳에서 쓸 문법을 배워요. 한번 도착한 곳은 열려 있어서, 다음 판부터 그곳의 첫 방에서 시작할 수 있어요.

하는 곳: https://mathgame.texaschess.kr

이과의 문과침공(YuAn_Games)에서 영감을 받은 별개의 게임이에요. 원작의 그림, 소리, 코드는 쓰지 않았어요.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 화면에 있는 글자와 버튼 |
| `style.css` | 색, 크기, 자리 |
| `js/grammar.js` | 카드, 문장 조립, 문법 검사, 피해 계산 |
| `js/rules.js` | 걷기와 점프, 탄알, 적의 규칙 |
| `js/boss.js` | 보스 여섯 명의 공격 |
| `js/places.js` | 방과 적의 배치, 책장, 학과 |
| `js/draw.js` | 낙서풍 그림 |
| `js/story.js` | 여는 이야기와 끝나는 이야기 |
| `js/sound.js` | 연필과 분필 소리 |
| `js/game.js` | 화면 바꾸기, 버튼, 한 판의 흐름 |
| `js/touch.js` | 휴대폰 스틱과 버튼 |
| `tools/preview.py` | 카카오톡 미리보기 그림 `preview.png` 만들기 |
| `tests/` | 버그가 없는지 확인하는 검사 |

숫자를 고치고 싶으면 카드의 피해는 `js/grammar.js`, 적의 체력은 `js/rules.js`의 `KINDS`, 방마다 나오는 적은 `js/places.js`의 `PLACES`를 보면 돼요.

## 검사하기

```
node --test "tests/*.test.js"
python3 tests/play.py
python3 tests/phone.py
```

아래 두 개는 Playwright와 크롬이 필요해요.
