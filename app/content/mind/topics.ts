/**
 * The brain dump: what opens when you click the drawing on the homepage.
 *
 * A tree of pills. The first screen shows the top layer (thoughts, tech, worldview, health);
 * clicking a pill zooms into its children. A node with children is a branch; a node
 * without is a leaf, and clicking a leaf opens its notes.
 *
 * A leaf's notes live at   app/content/mind/notes/<id>/<id>/.../<leaf id>.md
 * following its path, e.g. tech/rl/hyperparameters.md or thoughts/writing.md.
 * Markdown with LaTeX: $inline$ and $$display$$. A leaf without a file shows
 * "Nothing written here yet." Leaves that have notes get a dot on their pill.
 *
 * To add a node, add it here. Ids are used in file paths, so keep them
 * lowercase-with-dashes and don't rename one that already has notes.
 * The tech topics come from the Frontier AI study plan (Dec 2026 - Fall 2027).
 */

/** date: optional, shown under a leaf's title, written as you want it to appear (e.g. "12/5/25"). */
export type MindNode = { id: string; label: string; date?: string; children?: MindNode[] };

const TECH: MindNode[] = [
  {
    id: "ml",
    label: "ML",
    children: [
      { id: "regression-mle", label: "Regression & MLE" },
      { id: "bias-variance", label: "Bias–variance" },
      { id: "matrix-calculus", label: "Matrix calculus" },
      { id: "svd-conditioning", label: "SVD & conditioning" },
      { id: "backprop", label: "Backpropagation" },
      { id: "init-normalization", label: "Initialization & normalization" },
      { id: "gradient-descent", label: "Gradient descent" },
      { id: "adamw", label: "AdamW" },
      { id: "convex-optimization", label: "Convex optimization" },
    ],
  },
  {
    id: "llms",
    label: "LLMs",
    children: [
      { id: "bpe", label: "BPE tokenization" },
      { id: "attention", label: "Causal attention" },
      { id: "rope", label: "RoPE" },
      { id: "gqa", label: "GQA" },
      { id: "rmsnorm-swiglu", label: "RMSNorm & SwiGLU" },
      { id: "decoder-only", label: "Decoder-only transformers" },
      { id: "scaling-laws", label: "Scaling laws" },
      { id: "compute-optimal", label: "Compute-optimal training" },
      { id: "data-quality", label: "Data filtering & dedup" },
      { id: "evals", label: "Evals & contamination" },
    ],
  },
  {
    id: "gpus",
    label: "GPUs",
    children: [
      { id: "architecture", label: "GPU architecture" },
      { id: "coalescing-occupancy", label: "Coalescing & occupancy" },
      { id: "roofline", label: "Roofline model" },
      { id: "mixed-precision", label: "Mixed precision" },
      { id: "kernel-fusion", label: "Kernel fusion" },
      { id: "triton", label: "Triton" },
      { id: "flashattention", label: "FlashAttention" },
    ],
  },
  {
    id: "distributed",
    label: "Distributed training",
    children: [
      { id: "ddp", label: "DDP" },
      { id: "fsdp-zero", label: "FSDP / ZeRO" },
      { id: "tensor-pipeline", label: "Tensor & pipeline parallelism" },
      { id: "expert-parallelism", label: "Expert parallelism" },
      { id: "activation-checkpointing", label: "Activation checkpointing" },
      { id: "collectives", label: "Collectives" },
      { id: "interconnects", label: "NVLink & PCIe" },
      { id: "memory-flops", label: "Memory & FLOP math" },
    ],
  },
  {
    id: "inference",
    label: "Inference",
    children: [
      { id: "prefill-decode", label: "Prefill vs. decode" },
      { id: "kv-cache", label: "KV cache" },
      { id: "continuous-batching", label: "Continuous batching" },
      { id: "pagedattention", label: "PagedAttention" },
      { id: "speculative-decoding", label: "Speculative decoding" },
    ],
  },
  {
    id: "rl",
    label: "RL",
    children: [
      { id: "mdps-bellman", label: "MDPs & Bellman equations" },
      { id: "policy-gradients", label: "Policy gradients" },
      { id: "reinforce", label: "REINFORCE" },
      { id: "gae", label: "Advantages & GAE" },
      { id: "importance-sampling", label: "Importance sampling" },
      { id: "ppo", label: "PPO" },
      { id: "grpo", label: "GRPO" },
      { id: "dapo", label: "DAPO" },
      { id: "dpo", label: "DPO" },
      { id: "kl-entropy", label: "KL & entropy" },
      { id: "reward-shaping", label: "Reward shaping" },
      { id: "off-policy", label: "Off-policy & staleness" },
      { id: "failure-modes", label: "Failure modes" },
      { id: "hyperparameters", label: "Hyperparameters" },
    ],
  },
  {
    id: "research",
    label: "Research",
    children: [
      { id: "experiment-log", label: "Experiment logs" },
      { id: "hypotheses", label: "Hypotheses & predictions" },
      { id: "baselines", label: "Matched baselines" },
      { id: "seeds-uncertainty", label: "Seeds & uncertainty" },
      { id: "negative-results", label: "Negative results" },
      { id: "reading-papers", label: "Reading papers" },
    ],
  },
  {
    id: "algorithms",
    label: "Algorithms",
    children: [
      { id: "hashing", label: "Hashing" },
      { id: "two-pointers", label: "Two pointers" },
      { id: "sliding-window", label: "Sliding window" },
      { id: "binary-search", label: "Binary search" },
      { id: "trees", label: "Trees" },
      { id: "graphs", label: "Graphs" },
      { id: "dynamic-programming", label: "Dynamic programming" },
      { id: "heaps", label: "Heaps" },
      { id: "greedy", label: "Greedy" },
      { id: "backtracking", label: "Backtracking" },
    ],
  },
];

export const TOPICS: MindNode[] = [
  {
    id: "thoughts",
    label: "thoughts",
    children: [
      {
        id: "writing",
        label: "writing",
        children: [
          { id: "an-ode-to-my-mother", label: "an ode to my mother", date: "12/5/25" },
          { id: "9th-grade-troubles", label: "9th grade troubles", date: "10/29/22" },
        ],
      },
      { id: "musings", label: "musings" },
      { id: "scratchpad", label: "scratchpad" },
    ],
  },
  { id: "tech", label: "tech", children: TECH },
  {
    id: "worldview",
    label: "worldview",
    children: [
      { id: "chinese", label: "chinese" },
      { id: "philosophy", label: "philosophy" },
      {
        id: "travel",
        label: "travel",
        children: [{ id: "banff", label: "banff" }],
      },
    ],
  },
  {
    id: "health",
    label: "health",
    children: [
      { id: "weights", label: "weights" },
      { id: "old-prs", label: "old prs" },
    ],
  },
];
