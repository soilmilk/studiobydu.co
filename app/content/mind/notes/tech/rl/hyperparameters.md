`learning_rate` - too high = overfitting, too low = slow
``kl_coeff`` - KL divergence measures **how far the model is** from its original behavior. The coefficient controls how hard it is penalized for drifting (a leash)
- ideal: increase then *stabilizes*
`temperature` - Controls **randomness in generation.** Higher = more creative, lower = more repetitive 
`group_size = 8` - How many completions are generated per prompt for GRPO
``max_new_tokens`` - Max length the model can generate
`lora_rank` - number of parameters being used. higher = more expressive, but more memory. 
``batch-size`` - samples processed per GPU per step.
``grad_accumulation`` - 2 steps 

🔥 ``frac_zero_std`` - fraction of the samples where reward has zero variance, **want lower** because rewards not varying means model gets no learning signal 

``grad_norm`` - magnitude of gradients
- too small - learning stalls, model basically zero
- too big - model explodes, huge parameter updates, spits out nonsense
