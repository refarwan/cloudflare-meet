<script lang="ts">
  import Icon from "@iconify/svelte";

  import { resolve } from "$app/paths";

  import FilledButton from "#lib/components/FilledButton.svelte";

  interface Props {
    variant: "not_found" | "left";
    title: string;
    description: string;
    canCreateRoom?: boolean;
    creatingNew: boolean;
    backLabel: string;
    onStartNewRoom: () => void;
  }

  let {
    variant,
    title,
    description,
    canCreateRoom = false,
    creatingNew,
    backLabel,
    onStartNewRoom
  }: Props = $props();
</script>

<div class="flex flex-1 items-center justify-center p-4 sm:p-6">
  <div
    class="w-full max-w-md rounded-3xl border border-gray-200/80 bg-white p-7 text-center sm:p-9"
  >
    <div
      data-variant={variant}
      class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-theme-50 text-theme-600 data-[variant=not_found]:bg-red-50 data-[variant=not_found]:text-red-600"
    >
      {#if variant === "not_found"}
        <Icon icon="lucide:video-off" width="28" />
      {:else}
        <Icon icon="lucide:phone-off" width="26" />
      {/if}
    </div>
    <h1 class="mt-4 text-lg font-bold text-gray-900">{title}</h1>
    <p class="mt-2 text-sm text-gray-500">{description}</p>
    <div class="mt-6 space-y-2.5">
      {#if canCreateRoom}
        <FilledButton onclick={onStartNewRoom} loading={creatingNew}>
          <Icon icon="lucide:plus" width="16" />
          <span>Mulai Room Baru</span>
        </FilledButton>
      {/if}
      <a
        href={resolve("/meet")}
        class="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-100 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
      >
        <span>{backLabel}</span>
      </a>
    </div>
  </div>
</div>
