import { memo, ReactNode, useCallback } from "react";
import { Edit } from "@mui/icons-material";
import { IEditSkillDialogProp } from "../../interfaces/component_props.interface";
import { ISkillForm } from "../../interfaces/models.interface";
import useAppSkillModal from "../../hooks/useAppSkillModal";
import SkillFormModal from "./SkillFormModal";

function EditSkillModal({
  open,
  handleDialogCloseBtnClick,
  details,
  onAddHandler,
}: Readonly<IEditSkillDialogProp>): ReactNode {
  const { editSkill } = useAppSkillModal();

  const handleEditSubmit = useCallback(
    async (formData: ISkillForm, skillFile: File | null) => {
      const { _id, id, ...payload } = formData;
      if (!_id) {
        throw new Error("Received a corrupted payload, please try again!!!");
      }
      await editSkill(_id, payload, skillFile);
      await onAddHandler();
    },
    [editSkill, onAddHandler],
  );

  return (
    <SkillFormModal
      open={open}
      handleDialogCloseBtnClick={handleDialogCloseBtnClick}
      title="Update skill"
      HeadingIcon={Edit}
      SubmitIcon={Edit}
      initialDetails={details}
      validateExperience
      onSubmit={handleEditSubmit}
    />
  );
}

export default memo(EditSkillModal);
