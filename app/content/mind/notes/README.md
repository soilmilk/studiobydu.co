# Brain dump notes

One Markdown file per leaf (a pill with no children), at its path of ids from `../topics.ts`.
For example, notes for Tech → RL → PPO go in `tech/rl/ppo.md`, and Thoughts → Scratchpad in `thoughts/scratchpad.md`.

Write normal Markdown. Math uses LaTeX: `$...$` inline and `$$...$$` on its own lines for display.

```md
PPO keeps the new policy close to the old one by clipping the ratio
$r_t(\theta) = \pi_\theta(a_t \mid s_t) / \pi_{\theta_\text{old}}(a_t \mid s_t)$:

$$
L^{\text{CLIP}}(\theta) = \mathbb{E}_t\left[\min\left(r_t(\theta)\hat A_t,\ \text{clip}(r_t(\theta), 1-\epsilon, 1+\epsilon)\hat A_t\right)\right]
$$
```

A leaf with a file gets a blue dot on its pill. Files are read at build time, so commit and push to publish.

For an italic, gray closing line (like a postscript), wrap it in `<p class="aside">...</p>`.

## Photos

Put the image files in `public/mind/<path>/` and add one line per photo, with a short description in the brackets:

```md
![Moraine Lake and the Valley of the Ten Peaks, Banff](/mind/worldview/travel/banff/moraine-lake.jpg)

![Another photo](/mind/worldview/travel/banff/another.jpg)
```

`worldview/travel/banff.md` is the template. Photos show full width, one after another. JPEGs about
1–2000px on the long side keep the page fast.
