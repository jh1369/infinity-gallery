"use strict";

function installEditor(element, works, saveWork) {
  const editor = {
    dialog: element("studio-dialog"),
    form: element("studio-form"),
    target: element("choose-work"),
    name: element("work-name"),
    status: element("work-status"),
    photo: element("work-photo"),
    message: element("studio-message"),
    save: element("save-studio"),
    cancel: element("cancel-studio")
  };

  function loadEditorWork() {
    const work = works.find(item => item.id === editor.target.value);
    editor.name.value = work?.name || "";
    editor.status.value = work?.status || "涂装中";
    editor.photo.value = "";
    editor.photo.required = !work?.image;
    editor.message.hidden = true;
  }

  function openEditor() {
    const options = works.map(work => new Option(work.name, work.id));
    options.push(new Option("新作品", ""));
    editor.target.replaceChildren(...options);
    loadEditorWork();
    editor.dialog.showModal();
    editor.target.focus();
  }

  async function convertPhoto(file) {
    if (file.size > 30 * 1024 * 1024) throw Error("请选择 30 MB 以内的实拍照片。");
    const url = URL.createObjectURL(file);
    const photo = new Image();
    try {
      photo.src = url;
      await photo.decode();
      const scale = Math.min(1, 1500 / Math.max(photo.naturalHeight, photo.naturalWidth));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
      const brush = canvas.getContext("2d");
      brush.drawImage(photo, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", .9);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  editor.form.addEventListener("submit", async event => {
    event.preventDefault();
    const name = editor.name.value.trim();
    if (!name) {
      editor.name.focus();
      return;
    }
    editor.save.disabled = true;
    editor.cancel.disabled = true;
    try {
      const existing = works.find(work => work.id === editor.target.value);
      const file = editor.photo.files[0];
      const image = file ? await convertPhoto(file) : existing?.image;
      if (!image) throw Error("请添加一张自己的实拍照片。");
      const updated = { id: existing?.id || String(Date.now()), name, status: editor.status.value, image };
      await saveWork(existing, updated);
      editor.dialog.close();
    } catch (error) {
      editor.message.textContent = error.message || "照片暂时无法读取，请换一张试试。";
      editor.message.hidden = false;
    } finally {
      editor.save.disabled = false;
      editor.cancel.disabled = false;
    }
  });

  element("open-studio").addEventListener("click", openEditor);
  editor.cancel.addEventListener("click", () => editor.dialog.close());
  editor.target.addEventListener("change", loadEditorWork);
  editor.dialog.addEventListener("cancel", event => {
    if (editor.save.disabled) event.preventDefault();
  });
}
