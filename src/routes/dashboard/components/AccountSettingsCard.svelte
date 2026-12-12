<script lang="ts">
  import Icon from "@iconify/svelte";

  import FilledButton from "#lib/components/FilledButton.svelte";
  import Textfield from "#lib/components/Textfield.svelte";

  interface Props {
    initialUsername: string;
    initialName: string;
    onUpdated: (user: AuthUser) => void;
  }

  let { initialUsername, initialName, onUpdated }: Props = $props();

  let username = $state("");
  let name = $state("");
  let currentPassword = $state("");
  let newPassword = $state("");
  let confirmPassword = $state("");
  let saving = $state(false);
  let errorMessage = $state<string | null>(null);
  let successMessage = $state<string | null>(null);

  $effect(() => {
    username = initialUsername;
    name = initialName;
  });

  async function handleSave(e: Event) {
    e.preventDefault();
    errorMessage = null;
    successMessage = null;

    if (!currentPassword) {
      errorMessage = "Password saat ini wajib diisi.";
      return;
    }

    if (newPassword && newPassword.length < 6) {
      errorMessage = "Password baru minimal 6 karakter.";
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      errorMessage = "Konfirmasi password baru tidak cocok.";
      return;
    }

    saving = true;
    try {
      const res = await fetch("/api/settings/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          name: name.trim(),
          currentPassword,
          newPassword: newPassword || undefined
        })
      });
      const body = (await res.json().catch(() => ({}))) as {
        data?: { user: AuthUser };
        message?: string;
      };
      if (!res.ok || !body.data?.user) {
        errorMessage = body.message || "Gagal memperbarui akun admin.";
        return;
      }

      username = body.data.user.username;
      name = body.data.user.name;
      currentPassword = "";
      newPassword = "";
      confirmPassword = "";
      onUpdated(body.data.user);
      successMessage = "Akun admin berhasil diperbarui.";
    } catch {
      errorMessage = "Terjadi kesalahan saat menyimpan akun.";
    } finally {
      saving = false;
    }
  }
</script>

<section class="rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-8">
  <div>
    <h2 class="text-base font-bold text-gray-900">Pengaturan Akun Admin</h2>
    <p class="mt-1 text-xs text-gray-500">
      Ubah username, nama tampilan, atau password login admin.
    </p>
  </div>

  {#if errorMessage}
    <div
      class="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
    >
      <Icon icon="lucide:alert-circle" width="16" class="mt-0.5 shrink-0" />
      <span>{errorMessage}</span>
    </div>
  {/if}

  {#if successMessage}
    <div
      class="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
    >
      <Icon icon="lucide:check-circle-2" width="16" class="mt-0.5 shrink-0" />
      <span>{successMessage}</span>
    </div>
  {/if}

  <form onsubmit={handleSave} class="mt-5 space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <Textfield
        id="account-username"
        label="Username"
        bind:value={username}
        placeholder="admin"
        autocomplete="username"
        disabled={saving}
        required
      />

      <Textfield
        id="account-name"
        label="Nama Tampilan"
        bind:value={name}
        placeholder="Administrator"
        disabled={saving}
      />
    </div>

    <Textfield
      id="account-current-password"
      type="password"
      label="Password Saat Ini"
      bind:value={currentPassword}
      placeholder="Masukkan password saat ini"
      autocomplete="current-password"
      disabled={saving}
      required
    />

    <div class="grid gap-4 sm:grid-cols-2">
      <Textfield
        id="account-new-password"
        type="password"
        label="Password Baru (Opsional)"
        bind:value={newPassword}
        placeholder="Minimal 6 karakter"
        autocomplete="new-password"
        disabled={saving}
      />

      <Textfield
        id="account-confirm-password"
        type="password"
        label="Konfirmasi Password Baru"
        bind:value={confirmPassword}
        placeholder="Ulangi password baru"
        autocomplete="new-password"
        disabled={saving}
      />
    </div>

    <FilledButton type="submit" loading={saving}>
      <Icon icon="lucide:user-cog" width="16" />
      <span>Simpan Akun</span>
    </FilledButton>
  </form>
</section>
