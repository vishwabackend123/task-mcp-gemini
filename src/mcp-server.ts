import "dotenv/config";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { StdioServerTransport } from
  "@modelcontextprotocol/sdk/server/stdio.js";

import { z } from "zod";

import mongoose from "mongoose";

import { connectDB } from "./db.js";

import { Task } from "./models/Task.js";

import { User } from "./models/User.js";


const server = new McpServer({
  name: "task-management-mcp",
  version: "1.0.0"
});


const objectId = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid MongoDB ID"
);


function success(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2)
      }
    ]
  };
}


function failure(error: unknown) {
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: error instanceof Error
          ? error.message
          : "Something went wrong"
      }
    ]
  };
}


// -------------------------------------
// 1. CREATE TASK
// -------------------------------------

server.registerTool(
  "create_task",
  {
    title: "Create Task",
    description: "Create a new task in the task management system",

    inputSchema: {
      title: z.string().min(1).max(200),

      description: z.string().optional(),

      priority: z.enum([
        "low",
        "medium",
        "high"
      ]).default("medium"),

      assignedTo: objectId.optional(),

      dueDate: z.string().datetime().optional()
    }
  },

  async ({ title, description, priority, assignedTo, dueDate }) => {

    try {

      if (assignedTo && !(await User.exists({ _id: assignedTo }))) {
        throw new Error("Assigned user not found");
      }

      const task = await Task.create({

        title,

        description: description || "",

        priority,

        assignedTo: assignedTo || null,

        dueDate: dueDate ? new Date(dueDate) : null

      });

      return success(
        await task.populate("assignedTo", "name email")
      );

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 2. GET ALL TASKS
// -------------------------------------

server.registerTool(
  "get_tasks",
  {
    title: "Get Tasks",
    description: "Get all tasks with optional filters",

    inputSchema: {

      status: z.enum([
        "todo",
        "in_progress",
        "done"
      ]).optional(),

      priority: z.enum([
        "low",
        "medium",
        "high"
      ]).optional(),

      assignedTo: objectId.optional(),

      limit: z.number().int().min(1).max(100).default(30)

    }
  },

  async ({ status, priority, assignedTo, limit }) => {

    try {

      const filter: Record<string, unknown> = {};

      if (status) filter.status = status;

      if (priority) filter.priority = priority;

      if (assignedTo) filter.assignedTo = assignedTo;

      const tasks = await Task.find(filter)
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 })
        .limit(limit);

      return success(tasks);

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 3. GET TASK BY ID
// -------------------------------------

server.registerTool(
  "get_task_by_id",
  {
    title: "Get Task By ID",
    description: "Get a single task using its MongoDB ID",

    inputSchema: {
      taskId: objectId
    }
  },

  async ({ taskId }) => {

    try {

      const task = await Task.findById(taskId)
        .populate("assignedTo", "name email");

      if (!task) {
        throw new Error("Task not found");
      }

      return success(task);

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 4. UPDATE TASK
// -------------------------------------

server.registerTool(
  "update_task",
  {
    title: "Update Task",
    description: "Update task details",

    inputSchema: {

      taskId: objectId,

      title: z.string().min(1).max(200).optional(),

      description: z.string().optional(),

      priority: z.enum([
        "low",
        "medium",
        "high"
      ]).optional(),

      assignedTo: objectId.nullable().optional(),

      dueDate: z.string().datetime().nullable().optional()

    }
  },

  async ({ taskId, ...updates }) => {

    try {

      if (
        updates.assignedTo &&
        !(await User.exists({ _id: updates.assignedTo }))
      ) {
        throw new Error("User not found");
      }

      const patch: Record<string, unknown> = {
        ...updates
      };

      if (updates.dueDate !== undefined) {
        patch.dueDate = updates.dueDate
          ? new Date(updates.dueDate)
          : null;
      }

      const task = await Task.findByIdAndUpdate(
        taskId,
        patch,
        {
          new: true,
          runValidators: true
        }
      ).populate("assignedTo", "name email");

      if (!task) {
        throw new Error("Task not found");
      }

      return success(task);

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 5. UPDATE TASK STATUS
// -------------------------------------

server.registerTool(
  "update_task_status",
  {
    title: "Update Task Status",
    description: "Change task status",

    inputSchema: {

      taskId: objectId,

      status: z.enum([
        "todo",
        "in_progress",
        "done"
      ])

    }
  },

  async ({ taskId, status }) => {

    try {

      const task = await Task.findByIdAndUpdate(
        taskId,
        { status },
        {
          new: true,
          runValidators: true
        }
      );

      if (!task) {
        throw new Error("Task not found");
      }

      return success(task);

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 6. DELETE TASK
// -------------------------------------

server.registerTool(
  "delete_task",
  {
    title: "Delete Task",
    description: "Permanently delete a task by ID. Require user confirmation before invoking.",

    inputSchema: {
      taskId: objectId
    }
  },

  async ({ taskId }) => {

    try {

      const task = await Task.findByIdAndDelete(taskId);

      if (!task) {
        throw new Error("Task not found");
      }

      return success({
        message: "Task deleted successfully",
        taskId
      });

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 7. CREATE USER
// -------------------------------------

server.registerTool(
  "create_user",
  {
    title: "Create User",
    description: "Create a new task management user",

    inputSchema: {

      name: z.string().min(1).max(100),

      email: z.string().email()

    }
  },

  async ({ name, email }) => {

    try {

      const user = await User.create({
        name,
        email
      });

      return success(user);

    } catch (error) {

      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        return failure(
          new Error("Email already exists")
        );
      }

      return failure(error);

    }

  }
);


// -------------------------------------
// 8. GET USERS
// -------------------------------------

server.registerTool(
  "get_users",
  {
    title: "Get Users",
    description: "Get all registered users",

    inputSchema: {

      limit: z.number().int().min(1).max(100).default(50)

    }
  },

  async ({ limit }) => {

    try {

      const users = await User.find()
        .select("name email createdAt")
        .sort({ name: 1 })
        .limit(limit);

      return success(users);

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// 9. ASSIGN TASK
// -------------------------------------

server.registerTool(
  "assign_task",
  {
    title: "Assign Task",
    description: "Assign an existing task to a user",

    inputSchema: {

      taskId: objectId,

      userId: objectId

    }
  },

  async ({ taskId, userId }) => {

    try {

      const userExists = await User.exists({
        _id: userId
      });

      if (!userExists) {
        throw new Error("User not found");
      }

      const task = await Task.findByIdAndUpdate(
        taskId,
        {
          assignedTo: userId
        },
        {
          new: true
        }
      ).populate("assignedTo", "name email");

      if (!task) {
        throw new Error("Task not found");
      }

      return success(task);

    } catch (error) {

      return failure(error);

    }

  }
);


// -------------------------------------
// START MCP SERVER
// -------------------------------------

async function main() {

  await connectDB();

  const transport = new StdioServerTransport();

  await server.connect(transport);

  console.error("Task MCP Server Started");

}

main().catch((error) => {

  console.error("MCP Server Error:", error);

  process.exit(1);

});