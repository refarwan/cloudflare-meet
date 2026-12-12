<script lang="ts">
  import "@fontsource/poppins/400.css";
  import "@fontsource/poppins/500.css";
  import "@fontsource/poppins/600.css";
  import "@fontsource/poppins/700.css";
  import "@fontsource/poppins/800.css";
  import "./layout.css";

  import favicon from "#lib/assets/favicon.svg";
  import TopLoader from "#lib/components/TopLoader.svelte";

  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<TopLoader />

{@render children()}
