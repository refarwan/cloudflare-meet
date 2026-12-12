<script lang="ts">
  import Icon from "@iconify/svelte";

  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";

  import FilledButton from "#lib/components/FilledButton.svelte";
  import Textfield from "#lib/components/Textfield.svelte";

  let username = $state("");
  let password = $state("");
  let loading = $state(false);
  let errorMessage = $state<string | null>(null);

  async function handleLogin(e: Event) {
    e.preventDefault();
    if (!username.trim() || !password) {
      errorMessage = "Username dan password wajib diisi.";
      return;
    }

    loading = true;
    errorMessage = null;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        errorMessage = body.message || "Username atau password salah.";
        return;
      }

      const nextUrl = page.url.searchParams.get("redirect");
      if (nextUrl && nextUrl.startsWith("/")) {
        await goto(resolve("/dashboard"));
        return;
      }
      await goto(resolve("/dashboard"));
    } catch {
      errorMessage = "Terjadi kesalahan saat menghubungi server.";
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Login Admin · Cloudflare Meet</title>
</svelte:head>

<main class="flex min-h-screen w-full items-center justify-center bg-gray-50/80 p-4 sm:p-6">
  <div class="w-full max-w-md rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-9">
    <div class="mb-5 flex justify-center">
      <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-theme-600 text-white">
        <Icon icon="lucide:shield-check" width="22" />
      </div>
    </div>

    <div class="text-center">
      <h1 class="text-xl font-bold text-gray-900">Login Admin</h1>
      <p class="mt-1.5 text-sm text-gray-500">
        Masuk untuk membuat dan mengelola room Cloudflare Meet.
      </p>
    </div>

    {#if errorMessage}
      <div
        class="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
      >
        <Icon icon="lucide:alert-circle" width="16" class="mt-0.5 shrink-0" />
        <span>{errorMessage}</span>
      </div>
    {/if}

    <form onsubmit={handleLogin} class="mt-6 space-y-4">
      <Textfield
        id="admin-username"
        name="username"
        label="Username"
        bind:value={username}
        placeholder="Masukkan username admin"
        autocomplete="username"
        disabled={loading}
        required
      />

      <Textfield
        id="admin-password"
        name="password"
        type="password"
        label="Password"
        bind:value={password}
        placeholder="Masukkan password"
        autocomplete="current-password"
        disabled={loading}
        required
      />

      <FilledButton type="submit" {loading} class="mt-2">
        <Icon icon="lucide:log-in" width="18" />
        <span>Masuk</span>
      </FilledButton>
    </form>

    <div class="mt-6 text-center">
      <a
        href={resolve("/meet")}
        class="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-900"
      >
        <Icon icon="lucide:arrow-left" width="14" />
        <span>Kembali ke Halaman Meet</span>
      </a>
    </div>
  </div>
</main>
