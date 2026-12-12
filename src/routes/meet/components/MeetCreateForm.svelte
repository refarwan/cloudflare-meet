<script lang="ts">
  import Icon from "@iconify/svelte";

  import FilledButton from "#lib/components/FilledButton.svelte";
  import Textfield from "#lib/components/Textfield.svelte";
  import WhiteButton from "#lib/components/WhiteButton.svelte";

  interface Props {
    roomTitle: string;
    customRoomId: string;
    maxParticipants: string;
    creating: boolean;
    disabled: boolean;
    onTitleChange: (value: string) => void;
    onRoomIdChange: (value: string) => void;
    onRegenerateRoomId: () => void;
    onMaxParticipantsChange: (value: string) => void;
    onSubmit: () => void;
  }

  let {
    roomTitle,
    customRoomId,
    maxParticipants,
    creating,
    disabled,
    onTitleChange,
    onRoomIdChange,
    onRegenerateRoomId,
    onMaxParticipantsChange,
    onSubmit
  }: Props = $props();

  function handleRoomIdInput(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const sanitized = input.value
      .toLowerCase()
      .replace(/[\s_]+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-{2,}/g, "-")
      .slice(0, 40);
    input.value = sanitized;
    onRoomIdChange(sanitized);
  }

  function handleQuotaInput(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const digitsOnly = input.value.replace(/\D/g, "");
    input.value = digitsOnly;
    onMaxParticipantsChange(digitsOnly);
  }
</script>

<div class="mt-6 space-y-4">
  <Textfield
    id="meet-title-input"
    type="text"
    label="Judul Meet (Opsional)"
    value={roomTitle}
    placeholder="Contoh: Sesi Konsultasi / Diskusi Tim"
    disabled={creating || disabled}
    oninput={(e) => onTitleChange((e.currentTarget as HTMLInputElement).value.slice(0, 80))}
  />

  <div class="flex items-start gap-2">
    <Textfield
      id="meet-code-input"
      type="text"
      label="Kode Meet"
      value={customRoomId}
      placeholder="Contoh: diskusi-tim"
      disabled={creating || disabled}
      oninput={handleRoomIdInput}
      supporting={["Bisa diedit (3–40 karakter: huruf kecil, angka, dan -)."]}
      class="flex-1"
    />
    <WhiteButton
      type="button"
      onclick={onRegenerateRoomId}
      disabled={creating || disabled}
      class="mt-6.5 h-12 w-12 shrink-0 rounded-xl px-0"
    >
      <Icon icon="lucide:refresh-cw" width="16" />
      <span class="sr-only">Acak kode meet baru</span>
    </WhiteButton>
  </div>

  <Textfield
    id="meet-quota-input"
    type="text"
    label="Jumlah Maksimal Peserta"
    value={maxParticipants}
    placeholder="2 - 6"
    disabled={creating || disabled}
    oninput={handleQuotaInput}
    supporting={["Hanya angka, minimal 2 dan maksimal 6 peserta."]}
  />
</div>

<FilledButton onclick={onSubmit} loading={creating} {disabled} class="mt-4">
  <Icon icon="lucide:video" width="18" />
  <span>Mulai Video Call Baru</span>
</FilledButton>
