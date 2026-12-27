# 문과의 이과침공

단어 카드로 문장을 조립해 쏘는 2D 액션 게임이에요. 국어 문법에 맞는 문장만 발사돼요.

- 주소: https://mathgame.texaschess.kr/
- 컴퓨터: A, D 걷기 / Space 점프 / Shift 또는 S 구르기 / 마우스로 발사 / E 책상
- 휴대폰: 가로로 들고 화면 버튼과 조준 스틱으로 조작
- 게임은 `index.html` 한 파일이에요. 브라우저로 열면 바로 실행돼요.

## 테스트

```
node --test tests/*.test.js     # 문법, 피해, 움직임 규칙
python3 tests/play.py     # 컴퓨터로 플레이해 보기 (playwright 필요)
python3 tests/phone.py    # 휴대폰 크기와 동시 터치로 플레이해 보기
```

이과의 문과침공(YuAn_Games)에서 영감을 받은 별개의 게임이에요.
