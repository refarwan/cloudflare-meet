<script lang="ts">
  import Icon from "@iconify/svelte";

  import type { Snippet } from "svelte";

  interface Props {
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
    loading?: boolean;
    class?: string;
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
  }

  let {
    type = "button",
    disabled = false,
    loading = false,
    class: className = "",
    children,
    onclick
  }: Props = $props();
</script>

<button
  {type}
  disabled={disabled || loading}
  {onclick}
  class={[
    "flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-theme-600 text-sm font-semibold text-white transition-all duration-200 hover:bg-theme-700 active:scale-[0.99] active:bg-theme-800 disabled:cursor-not-allowed disabled:opacity-60",
    className
  ]}
>
  {#if loading}
    <Icon icon="lucide:loader-2" class="h-4 w-4 animate-spin" />
  {/if}
  {#if children}
    {@render children()}
  {/if}
</button>
