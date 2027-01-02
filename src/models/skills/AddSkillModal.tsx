import { memo, ReactNode, useCallback } from "react";
import { Add, Send } from "@mui/icons-material";
import { IGlobalDialogProp } from "../../interfaces/component_props.interface";
import { ISkillForm } from "../../interfaces/models.interface";
import useAppSkillModal from "../../hooks/useAppSkillModal";
import SkillFormModal from "./SkillFormModal";

function AddSkillModal({ open, handleDialogCloseBtnClick, onAddHandler }: Readonly<IGlobalDialogProp>): ReactNode {
  const { addSkill } = useAppSkillModal();

  const handleAddSubmit = useCallback(
    async (formData: ISkillForm, skillFile: File | null) => {
      const payload = {
        name: formData.name,
        experience: formData.experience,
        description: formData.description,
        priority: formData.priority,
      };
      await addSkill(payload, skillFile);
      await onAddHandler();
    },
    [addSkill, onAddHandler],
  );

  return (
    <SkillFormModal
      open={open}
      handleDialogCloseBtnClick={handleDialogCloseBtnClick}
      title="Add skill"
      HeadingIcon={Add}
      SubmitIcon={Send}
      onSubmit={handleAddSubmit}
    />
  );
}

export default memo(AddSkillModal);
