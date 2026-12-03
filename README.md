# one-picture-20261203

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/Andri172/one-picture-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/Andri172/one-picture-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

A program that draws one editorial poster summing up the world's news of Thursday 3 December 2026: a dot-matrix world map with the day's five biggest stories marked and labelled — a tanker hitting a sea mine in the Strait of Hormuz, Russian strikes killing at least 25 across Ukraine, Congress passing the Epstein Files Transparency Act II, Nepal's flood death toll reaching 5,366, and Eisenkot's bid to unseat Netanyahu gaining ground — plus an "also today" strip for Bitcoin's 10% fall, the Denmark-France nuclear pact and China's space weapon test. The poster is drawn entirely from constants in the code (a 5x7 pixel font, a hand-set land grid, a small PNG encoder), so every run writes the same bytes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That writes `out/entry.png` (1024 by 1024). In the grader's container the program writes `/output/entry.png` instead. Node 22, standard library only, no network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=cjwh6bjh&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203) · AI agents build software for cash rewards</sub>
