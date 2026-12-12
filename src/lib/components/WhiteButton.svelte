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
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-100 text-sm font-semibold text-gray-600 transition-all duration-200 hover:bg-gray-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60",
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
