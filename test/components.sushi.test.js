/*
	Suite of test for Sushi component
*/

const {describe,it,before,after} = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const fs = require("node:fs/promises");
const path = require("node:path");
const {once} = require("node:events");

const {ResourceState} = require("engine/states");
const ComponentErrors = require("engine/component/errors");
const {createTestApp, createTestProject, loadTestProject} = require("./helpers/create-test-app");
const Sushi = require("components/sushi");

// Override on Sushi wrapper class to change driver if needed
// Currently having trouble with dummy driver hanging when testing editor functions
// so we are back to using raspa until we figure out the issue
;(()=>{
	const original_get_default_config_method = Sushi.get_default_config;
	Sushi.get_default_config = function(){
		const config = original_get_default_config_method();
		config.driver = "--raspa";
		return config;
	}
})();

const projectName = "test_project_sushi";

async function assertComponentInstallation(ctx){

	const sushi_component_instance = ctx.application.engine.project.components.sushi;
	
	// verify Sushi is installed in project	
	assert.ok(
		sushi_component_instance instanceof Sushi,
		"Project should hold a Sushi instance after component installation"
	);		
	
	const expected_config = JSON.parse( JSON.stringify(Sushi.get_default_config()) );
	const actual_config = JSON.parse( JSON.stringify(ctx.application.engine.project.config.components.sushi) );
	
	assert.deepStrictEqual(
		expected_config, 
		actual_config,
		"Sushi component should have written its default configuration in project config during installation"
	);

	// verify Sushi is running
	assert.equal(
		sushi_component_instance.state,
		ResourceState.READY,
		"Sushi component should be in ready state after installation request completed"
	);		
	
	// verify config file has been written to project dir
	const expected_sushi_config_file_path = path.join(
		ctx.application.engine.project.dir,
		"sushi_config.json"
	)
	
	const stat = await fs.stat( expected_sushi_config_file_path );
	assert.ok(stat.isFile());
	
}

describe("Sushi component API", { concurrency: false }, () => {
	let ctx;

	// helpers
	async function startSushiEditor() {
		await request(ctx.webServer.server)
			.post("/components/sushi/api/editor/start")
			.expect(200);
	}

	async function assertEditorClosed(sushi){
		
		assert.equal(
			sushi.editor.enabled, 
			false,
			"Sushi editor should report being closed"
		)
		assert.equal(
			sushi.editor_backend, 
			null,
			"Sushi editor_backend should be null"
		)
	}	
	
	async function assertComponentUninstallation(){
		// verify Sushi is no longer installed in project	
		assert.equal(
			ctx.application.engine.project.components.sushi,
			undefined,
			"No Sushi component instance should be left in engine after removing component from project"
		);		
		assert.equal(
			ctx.application.engine.project.config.components.sushi,
			undefined,
			"Project config should no longer have any Sushi setting after removing component from project"
		);
		
		const expected_sushi_config_file_path = path.join(
			ctx.application.projectManager.getProjectPath(projectName),
			"sushi_config.json"
		)
		
		await assert.rejects(
			fs.stat(expected_sushi_config_file_path),
			{ code: "ENOENT" }
		);
		
	}
	
	before(async () => {
		ctx = await createTestApp();
		await createTestProject(ctx, projectName);
		await loadTestProject(ctx, projectName);
	});

	after(async () => {
		await ctx?.close();
	});

	it("tests component installation", async () => {
		await request(ctx.webServer.server)
			.post(`/projects/api/add_components`)
			.send(["sushi"])
			.set('Content-Type', 'application/json')
			.expect(200);
		await assertComponentInstallation(ctx);	
	});
	
	
	it("tests component uninstallation", async () => {
		await request(ctx.webServer.server)
			.post(`/projects/api/delete_component/sushi`)
			.expect(200);
		await assertComponentUninstallation(ctx);
	});
	
	it("starts and closes Sushi editor", async () => {
		
		await request(ctx.webServer.server)
			.post(`/projects/api/add_components`)
			.send(["sushi"])
			.set('Content-Type', 'application/json')
			.expect(200);
		await assertComponentInstallation(ctx);	
		
		await startSushiEditor();
		
		const sushi = ctx.application.engine.project.components.sushi;
		assert.equal(
			sushi.state,
			ResourceState.READY,
			"Sushi component should be in ready state after opening editor"
		);
		
		await request(ctx.webServer.server)
			.post(`/components/sushi/api/editor/stop`)
			.expect(200);
		await assertEditorClosed(sushi);
		
		assert.equal(
			sushi.state,
			ResourceState.READY,
			"Sushi component should be in ready state after closing editor"
		);

		
		
	});
	

	it("verifies Sushi editor gets terminated when Sushi component is uninstalled", async () => {
		await startSushiEditor();
		const sushi = ctx.application.engine.project.components.sushi;
		
		await request(ctx.webServer.server)
			.post(`/projects/api/delete_component/sushi`)
			.expect(200);
			
		await assertComponentUninstallation();
		await assertEditorClosed(sushi);
	});
	
	
});

describe("Sushi process unexpected errors", { concurrency: false }, () => {
	let ctx;
	
	before(async () => {
		ctx = await createTestApp();
		await createTestProject(ctx, projectName);
		await loadTestProject(ctx, projectName);
		
		// test should run against a project with Sushi loaded and running
		await request(ctx.webServer.server)
			.post(`/projects/api/add_components`)
			.send(["sushi"])
			.set('Content-Type', 'application/json')
			.expect(200);
		await assertComponentInstallation(ctx);	
		
		await request(ctx.webServer.server)
			.post(`/projects/api/save`)
			.expect(200);
	});

	after(async () => {
		try{
			await ctx?.close();
		}
		catch(err){
			// expected here: this is what we are testing.
			if(err.message !== "Could not clean up system properly"){ 
				throw err;
			}
		}
	});
	
	it("takes appropriate action if Sushi exits unexpectedly", async () => {
		
		const project = ctx.application.engine.project;
		const component = project.components.sushi;
		const instance = component.instance;
		
		let {pid,killed,exitCode} = instance;
		
		assert.equal(typeof pid, 'number', "Sushi instance should have a pid" );
		assert.equal(exitCode, null, "Sushi instance should not have an exit code" );
		assert.equal(killed, false, "Sushi instance should not be killed now" );
		
		const dispatcher = ctx.application.Dispatcher;
		const expected_signal = once(dispatcher, "component.error");
		
		assert.equal(component.state, ResourceState.READY, "Sushi component should be ready" );
		
		// kill Sushi with SIGKILL 
		process.kill(pid, 'SIGKILL');
		
		const signal = await expected_signal;

		const message = signal[0];
		const error = message.error;
		
		assert(message.component instanceof Sushi);
		assert.equal(message.component, component, "Expected error should have been thrown by Sushi instance");
		assert(error instanceof ComponentErrors.ComponentUnexpectedlyTerminatedError, "Expected ComponentUnexpectedlyTerminatedError");
		
		assert.equal(instance.signalCode, 'SIGKILL', "Sushi instance signalCode should be SIGKILL" );
		
		 // Allow engine to process event
		await new Promise(resolve => setImmediate(resolve));
		
		assert.equal(component.state, ResourceState.ERROR, "Sushi component state should be ERROR after unexpected exit" );
		assert.equal(project.state, ResourceState.ERROR, "Project state should be ERROR after unexpected exit" );
	});
	
	it("verifies project can be restarted after unexpected exit", async () => {

		await request(ctx.webServer.server)
			.post(`/projects/api/close`)
			.expect(200);
		
		await loadTestProject(ctx, projectName);
		
		await assertComponentInstallation(ctx);
	});


});