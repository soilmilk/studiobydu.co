# Brain dump notes

One Markdown file per subtopic: `<topic id>/<subtopic id>.md`, using the ids in `../topics.ts`.
For example, notes for RL → PPO go in `rl/ppo.md`.

Write normal Markdown. Math uses LaTeX: `$...$` inline and `$$...$$` on its own lines for display.

```md
PPO keeps the new policy close to the old one by clipping the ratio
$r_t(\theta) = \pi_\theta(a_t \mid s_t) / \pi_{\theta_\text{old}}(a_t \mid s_t)$:

$$
L^{\text{CLIP}}(\theta) = \mathbb{E}_t\left[\min\left(r_t(\theta)\hat A_t,\ \text{clip}(r_t(\theta), 1-\epsilon, 1+\epsilon)\hat A_t\right)\right]
$$
```

A subtopic with a file gets a blue dot on its pill. Files are read at build time, so commit and push to publish.
