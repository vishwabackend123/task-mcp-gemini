import mongoose, { Schema } from "mongoose";

const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["todo", "in_progress", "done"],
      default: "todo"
    },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    dueDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

taskSchema.index({ status: 1, priority: 1 });
taskSchema.index({ assignedTo: 1, createdAt: -1 });

export const Task =
  mongoose.models.Task ||
  mongoose.model("Task", taskSchema);