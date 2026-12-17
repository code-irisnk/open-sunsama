import { describe, expect, it } from "vitest";
import { transformTimeBlock } from "./time-blocks.js";

const baseRaw = {
  id: "block-1",
  userId: "user-1",
  taskId: "task-1",
  title: "Draft quarterly plan",
  description: null,
  date: "2026-12-08",
  startTime: "09:00",
  endTime: "10:00",
  durationMins: 60,
  color: "#3B82F6",
  position: 0,
  createdAt: "2026-12-08T08:00:00.000Z",
  updatedAt: "2026-12-08T08:00:00.000Z",
};

describe("transformTimeBlock", () => {
  it("populates taskCompletedAt from the joined task when completed", () => {
    const block = transformTimeBlock({
      ...baseRaw,
      task: { id: "task-1", completedAt: "2026-12-08T09:45:00.000Z" },
    });
    expect(block.taskCompletedAt).toEqual(new Date("2026-12-08T09:45:00.000Z"));
  });

  it("sets taskCompletedAt to null when the joined task is incomplete or absent", () => {
    expect(
      transformTimeBlock({ ...baseRaw, task: { id: "task-1", completedAt: null } }).taskCompletedAt
    ).toBeNull();
    expect(
      transformTimeBlock({ ...baseRaw, taskId: null, task: null }).taskCompletedAt
    ).toBeNull();
  });
});
