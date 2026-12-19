---
title: TEngine Deep Dive 2 - The Legacy Renderer
date: 2026-12-19
---
## Notice
This article is written whilst The TEngine Renderer is actively being modernized to take into consideration the following: (1) Visibility Optimization, (2) Instancing and Draw Batching, (3) Asynchronous Resource Management, (4) GPU-driven rendering, (5) Compute Shaders, and (6) Demand-Driven Geometry Streaming. As such much of the architectural blueprint to be outlined in this article might already be updated. However, once changes are in place there will be subsection headers underneath certain sections affected so as to provide historical context (the old text) and what changed.

This article is written whilst TEngine's renderer is actively being modernized to take into consideration the following (1) Visibility Optimization, (2) Instancing and Draw Batching, (3) Asynchronous Resource Management, (4) GPU-driven rendering, (5) Compute Shaders, and (6) Demand-Driven Geometry Streaming. As such, much of the architectural blueprint to be outlined in this article might already be outdated. However, As of the time of this writing, I have already set into stone the actual architectural Evolution that the engine's renderer will path towards.

I would say that this is an excellent time to write an article deep dive into TEngine's renderer architecture: it allows us to compare the what would soon be legacy, to what it will be (not yet implemented at the time of this writing), allowing us to see from the lens of an architectural evolution.

Much of the decisions made are aided through lessons learned from Part 1 of the following material: [Mastering Graphics Programming with Vulkan](https://www.packtpub.com/en-us/product/mastering-graphics-programming-with-vulkan-9781806116362).

## Architectural Evolution
Just to have an idea as to which direction the renderer is headed. The following textual graphic illustrates the old to the planned new.

### GPU Memory
Individual Vulkan Memory Allocations -> VMA-managed memory blocks 
### Resource Destruction
Wait for GPU to become idle -> Retire resources when GPU work completes
### Asset Uploads
Allocate, submit, wait per resource -> Persistent staging buffer and batched submissions
### Synchronization 
Legacy barriers and individual fences -> Synchronization2 and timeline semaphores
### Rendering Passes
VkRenderPass and VKFrameBuffer -> Dynamic Rendering and Explicit Transitions
### Pipeline Compilation
No persistent Vulkan pipeline cache -> Serialized Pipeline Cache 
### Debugging 
Raw Vulkan handles and validation messages -> Named resources and labeled rendering passes 

The aforementioned are the decisions set in stone, albeit there were others that were considered, I have marked them as deferred after consideration. Refer to the following for the deferred:
1. Bindless Rendering - The current architecture has individual texture descriptor sets bound per draw. Bindless rendering essentially has shared descriptor tables accessed through shader-side indices. The reason for deferral is... uh... the deferral of another concept: GPU-driven rendering
2. CPU Multithreading - Currently, the engine uses a sequential workflow, multithreading adds task schedulers, thread pools, and parallel command recording. The reason for deferral is that GPU-driven rendering may substantially reduce CPU workload.
3. Frame Graph - .... Too complicated, and honestly current architecture only uses 5 passes as of current, so it introduces needless complexity. But this is in for serious consideration should new passes be added.
4. Compute Infrastructure - Currently only vertex and fragment shaders are used, and it will stay that way for some time until a rather heavy workload necessitates such an infrastructure.

## Legacy Rendering Architecture
TEngine currently uses a CPU-driven, multipass forward renderer built on Vulkan 1.3, with Slang as its shading language and SDL3 for platform integration. The renderer is designed with cel-shaded environments, 3D models, and billboards as opposed to photorealistic rendering. Essentially, it is desgiend to produce stylized graphics rather than realistic graphics, which allowed it to omit certain features other engines would consider essetnial.

The CPU is responsible for preparing the frame, collecting scene data, organizing draw commands, preparing GPU resources, and submitting commands to the GPU. The GPU's primary purpose is processing geometry, rasterization, lighting, shadows, and other visual effects. Essentially, there is absolutely no GPU-driven draw submission, indirect drawing, or explicit frustum and occlusion culling. Simply, CPU decides what to draw, GPU draws them, GPU doesn't make decisions.

Lighting is evaluated during world rendering, which makes this a forward renderer. Directional, point, and spot lights are supported. Local lights are evaluated by iterating through them in the framgment shader rather than determining which lights are relevant to specific regions of the scene through tiled or clustered lighting.

Directional shadows use a shadow map, while point and spot lights share a shadow atlas. Each spot light uses one shadow map, while each point light uses six to cover all directions. Geometry is rendered from the corresponding light perspectives to generate these maps.

Shader resources are accessed through conventional Vulkan descriptor sets... Descriptor sets tell shaders where these resources are located. Global rendering parameters are stored in uniform buffers, while per-draw data and local-light information are stored in storage buffers. Push constants are used to identify which draw record the shader should access. Individual textures have their own descriptor pools and descriptor sets, which are rebound when neceswsary. There is no bindless resource architecture.

GPU memory management is pretty much straightforward. Buffers and Images have their own memory allocations. CPU-side buffer updates involve mapping memory, copying data, and unmapping it. There is no persistent mapping, generalized transient resource allocator, or memory aliasing.

Resource uploads are synchronous. Meshes and textures are uploaded through temporary staging resources and the CPU waits for the corresponding GPU operations to complete. Vertex and index buffers are uploaded separately. There is no asynchronous asset streaming, staging ring buffer, batched transfer system, or dedicated transfer queue.

Synchronization is handled manually through fences, binary semaphores, pipeline barriers, and render-pass dependencies. There are no dedicated asynchronous compute workloads.

Resource destruction is explicitly managed. Certain operations, such as resource release, pipeline recreation, and swapchain recreation, require waiting for the entire device  to become idle. There is no deferred destruction system or timeline-based resource retirement. 

Graphics pipelines are constructed using traditional Vulkan render passes and predefined pipeline configurations. Command buffer recording is CPU-driven and is not multithreaded. Rendering operations, resource transitions, and synchronization requirements are all manually coordinated by the renderer.

The aforementioned is the full renderer architecture appended with statements clearly implying what is missing, to also imply the natural evolution of the renderer.

## ...
That is all...
